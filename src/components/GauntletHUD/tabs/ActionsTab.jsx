/**
 * ActionsTab.jsx
 * Actions tab component for GauntletPlayerHUD
 * Includes combat actions, attacks, spells, features, and quick action bar
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getCharacterActions, canCastSpell, canUseFeature } from '../../../utils/characterActions';
import { getSpellIcon } from '../../../config/spellIconMapping';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import { FloatingQuickbar, QuickActionSlot, ActionSelectionModal } from '../components/ActionQuickbar';
import { getItemTypeIcon } from '../hudConstants';

const LONG_PRESS_MS = 550;
const LONG_PRESS_MOVE_TOLERANCE = 10;

// Manual Roll Prompt Component
export const ManualRollPrompt = ({ type, dice, bonus, mode, onConfirm, onCancel }) => {
  const numericBonus = Number(bonus) || 0;
  const isRawMode = mode === 'manual-raw';
  const minValue = isRawMode ? 1 : 0;
  const maxValue = isRawMode ? 20 : 40;
  const clampManualValue = (nextValue) => {
    const numericValue = Number(nextValue);
    return Math.max(minValue, Math.min(maxValue, Number.isFinite(numericValue) ? numericValue : minValue));
  };
  const [value, setValue] = useState(() => (
    isRawMode ? 10 : clampManualValue(10 + numericBonus)
  ));

  const total = isRawMode ? value + numericBonus : value;
  
  return (
    <div className="manual-roll-overlay" onClick={onCancel}>
      <div className="manual-roll-prompt" onClick={e => e.stopPropagation()}>
        <div className="manual-roll-title">Manual Roll Required</div>
        <div className="manual-roll-info">
          <div className="manual-roll-type">{type}</div>
          <div className="manual-roll-dice">{dice}</div>
          {isRawMode ? (
            <div className="manual-roll-bonus">
              Your Bonus: {numericBonus >= 0 ? '+' : ''}{numericBonus}
            </div>
          ) : (
            <div className="manual-roll-bonus">
              Enter final total
            </div>
          )}
        </div>
        
        <div className="manual-roll-input-area">
          <button 
            className="manual-roll-adjust-btn"
            onClick={() => setValue(v => Math.max(minValue, v - 1))}
          >
            −
          </button>
          <input
            type="number"
            className="manual-roll-value"
            value={value}
            onChange={e => setValue(clampManualValue(parseInt(e.target.value, 10)))}
            min={minValue}
            max={maxValue}
          />
          <button 
            className="manual-roll-adjust-btn"
            onClick={() => setValue(v => Math.min(maxValue, v + 1))}
          >
            +
          </button>
        </div>
        
        <div className="manual-roll-total">
          Total: <strong>{total}</strong>
        </div>
        
        <div className="manual-roll-actions">
          <button className="manual-roll-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button className="manual-roll-confirm" onClick={() => onConfirm(value)}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

// Actions Tab Component - Dynamic actions based on character equipment, spells, and features
const ActionsTab = ({
  character,
  isCurrentTurn,
  canAct,
  onAction,
  gauntletMode,
  itemsAtPosition = [],
  dispatch,
  corner,
  isRotated,
  turnState,
  hudRef,
  strongholdBattleUsage = {},
  strongholdActivities = {},
  gauntletDispatch
}) => {
  // Get all character actions dynamically
  const actions = useMemo(() => {
    return getCharacterActions(character);
  }, [character]);
  
  // Quick action slots state (6 slots)
  const [quickSlots, setQuickSlots] = useState([null, null, null, null, null, null]);
  const [showQuickbarPopout, setShowQuickbarPopout] = useState(false);
  const [showActionSelection, setShowActionSelection] = useState(null);
  const [rulesEntry, setRulesEntry] = useState(null);
  const longPressTimerRef = useRef(null);
  const pressOriginRef = useRef(null);
  const suppressNextClickRef = useRef(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  useEffect(() => clearLongPress, []);

  const getRulesEntry = (action, kind) => {
    if (kind === 'spell') {
      return { item: action.spell || action, category: 'spells' };
    }

    if (kind === 'feature') {
      const feature = action.feature || action;
      return {
        category: 'features',
        item: {
          ...feature,
          name: feature.name || action.name,
          source: feature.source || action.source || character?.class || character?.characterClass,
          entries: feature.entries || (feature.description || action.description ? [feature.description || action.description] : null),
          description: feature.description || action.description,
          actionType: action.actionType || feature.actionType,
          uses: action.uses || feature.uses,
          requirements: feature.requirements || feature.prerequisite
        }
      };
    }

    return {
      category: 'actions',
      item: {
        ...action,
        entries: action.entries || (action.description ? [action.description] : null),
        source: action.source || 'D&D Combat Rules'
      }
    };
  };

  const startRulesLongPress = (event, action, kind) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    clearLongPress();
    suppressNextClickRef.current = false;
    pressOriginRef.current = { x: event.clientX, y: event.clientY };
    longPressTimerRef.current = setTimeout(() => {
      suppressNextClickRef.current = true;
      setRulesEntry(getRulesEntry(action, kind));
      longPressTimerRef.current = null;
    }, LONG_PRESS_MS);
  };

  const moveRulesLongPress = (event) => {
    const origin = pressOriginRef.current;
    if (!origin) return;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > LONG_PRESS_MOVE_TOLERANCE) {
      clearLongPress();
    }
  };

  const getRulesPressProps = (action, kind, isDisabled, activate) => ({
    onPointerDown: (event) => startRulesLongPress(event, action, kind),
    onPointerMove: moveRulesLongPress,
    onPointerUp: clearLongPress,
    onPointerCancel: clearLongPress,
    onPointerLeave: clearLongPress,
    onContextMenu: (event) => event.preventDefault(),
    onClick: (event) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        event.preventDefault();
        return;
      }
      if (!isDisabled) activate();
    },
    'aria-disabled': isDisabled
  });
  
  // Load quick slots from character data or localStorage
  useEffect(() => {
    if (character?.id) {
      const savedSlots = localStorage.getItem(`quickSlots_${character.id}`);
      if (savedSlots) {
        try {
          const parsed = JSON.parse(savedSlots);
          // Validate and restore slots by matching action IDs
          const restoredSlots = parsed.map(savedAction => {
            if (!savedAction) return null;
            // Find matching action in current actions
            const allActions = [
              ...actions.attacks,
              ...actions.cantrips,
              ...actions.spells,
              ...actions.features,
              ...actions.standard,
              ...actions.bonus,
              ...actions.reactions
            ];
            return allActions.find(a => a.id === savedAction.id) || null;
          });
          setQuickSlots(restoredSlots);
        } catch (e) {
          console.warn('Failed to parse quick slots:', e);
        }
      }
    }
  }, [character?.id, actions]);
  
  // Save quick slots when changed
  useEffect(() => {
    if (character?.id && quickSlots.some(s => s !== null)) {
      localStorage.setItem(`quickSlots_${character.id}`, JSON.stringify(quickSlots));
    }
  }, [quickSlots, character?.id]);
  
  // Handle quick slot assignment
  const handleSlotAssign = (index, action) => {
    setQuickSlots(prev => {
      const newSlots = [...prev];
      newSlots[index] = action;
      return newSlots;
    });
    setShowActionSelection(null);
  };
  
  // Handle using a quick slot action
  const handleQuickSlotUse = (action) => {
    if (!canAct || !action) return;
    onAction(action.type, action);
  };
  
  // Handle slot long-press for assignment
  const handleSlotLongPress = (index) => {
    setShowActionSelection(index);
  };
  
  // Handle pickup action (FREE action - doesn't consume action economy)
  const handlePickup = (item) => {
    if (!character?.id || !dispatch) return;
    
    // Use reducer action for floor items
    dispatch({
      type: 'PICKUP_FLOOR_ITEM',
      payload: {
        itemId: item.id,
        characterId: character.id
      }
    });
    
    // Log the pickup
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name || 'Character',
        content: `picked up ${item.name}!`,
        type: 'system',
        timestamp: Date.now()
      }
    });
    
    // Also call legacy gauntlet pickup if available
    if (window.gauntletPickupItem) {
      window.gauntletPickupItem(item.id, character.id);
    }
  };

  const useSharedStrongholdGift = (chargeKey, ability, label, mode) => {
    if (!gauntletDispatch || (strongholdBattleUsage[chargeKey] || 0) <= 0) return;
    gauntletDispatch({ type: 'USE_STRONGHOLD_CHARGE', payload: { key: chargeKey } });
    dispatch({
      type: 'ACTIVATE_STRONGHOLD_COMBAT_ABILITY',
      payload: { characterId: character.id, ability, mode }
    });
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        text: `${label} is prepared for the next attack.`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  const requestArenaDrop = () => {
    if (!gauntletDispatch || (strongholdBattleUsage.gongSummons || 0) <= 0) return;
    const resonance = strongholdActivities.gongResonance || 'wonder';
    const dropData = {
      war: { name: "Alchemist's Fire", damage: '1d4', damageType: 'fire' },
      mercy: { name: 'Potion of Healing', healing: '2d4+2' },
      wonder: { name: 'Utility Potion', effect: 'gain-advantage-on-next-ability-check' }
    }[resonance];
    gauntletDispatch({ type: 'USE_STRONGHOLD_CHARGE', payload: { key: 'gongSummons' } });
    dispatch({
      type: 'DROP_FLOOR_ITEM',
      payload: {
        item: {
          id: `gong-request-${Date.now()}-${character.id}`,
          ...dropData,
          type: 'consumable',
          quantity: 1,
          temporary: true,
          expiresAfterCombat: true,
          strongholdSource: 'Gong of Cyrelei'
        },
        gridX: (character.gridX || 0) + 1,
        gridY: character.gridY || 0,
        droppedBy: 'The crowd'
      }
    });
  };
  
  // Helper to get spell slot display
  const getSpellSlotDisplay = (spellLevel) => {
    if (!character?.spellcasting?.spellSlots) return null;
    
    // Find lowest available slot at this level or higher
    for (let level = spellLevel; level <= 9; level++) {
      const slot = character.spellcasting.spellSlots[level];
      if (slot) {
        const current = slot.current !== undefined ? slot.current : slot;
        const max = slot.max !== undefined ? slot.max : slot;
        return { level, current, max };
      }
    }
    return null;
  };
  
  // Gauntlet-specific bonus actions
  const gauntletBonusActions = gauntletMode ? [
    { id: 'showboat', icon: '🎭', name: 'Showboat', type: 'SHOWBOAT', description: 'Perform for the crowd to gain favor!', actionType: 'bonus' }
  ] : [];
  
  // Calculate action economy state
  const actionUsed = turnState?.actionUsed || false;
  const bonusActionUsed = turnState?.bonusActionUsed || false;
  const reactionUsed = turnState?.reactionUsed || false;
  const movementUsed = turnState?.movementUsed || 0;
  const movementMax = turnState?.movementMax || (typeof character?.speed === 'object' ? (character.speed.walk || 30) : (character?.speed || 30));
  const movementRemaining = Math.max(0, movementMax - movementUsed);
  
  // Check if character can take specific action types
  const canTakeAction = canAct && !actionUsed;
  const canTakeBonusAction = canAct && !bonusActionUsed;
  const canTakeReaction = canAct && !reactionUsed;
  const canMove = canAct && movementRemaining > 0;
  
  // Check if all actions are exhausted (for End Turn highlighting)
  const allActionsExhausted = actionUsed && bonusActionUsed && movementRemaining <= 0;
  
  // Determine if an action can be taken based on its action type
  const canTakeActionOfType = (actionType) => {
    if (!canAct) return false;
    
    switch (actionType) {
      case 'bonus':
        return canTakeBonusAction;
      case 'reaction':
        return canTakeReaction;
      case 'free':
        return true; // Free actions are always available
      case 'attack': // Attack actions use the standard action
      case 'action':
      default:
        return canTakeAction;
    }
  };
  
  // Get the reason why an action is unavailable
  const getUnavailableReason = (actionType) => {
    switch (actionType) {
      case 'bonus':
        return bonusActionUsed ? 'Bonus action already used' : '';
      case 'reaction':
        return reactionUsed ? 'Reaction already used' : '';
      case 'attack':
      case 'action':
      default:
        return actionUsed ? 'Action already used' : '';
    }
  };
  
  // Render an action button
  const renderActionButton = (action, canUse = true, extraInfo = null) => {
    const actionType = action.actionType || 'action';
    const canTakeThis = canTakeActionOfType(actionType);
    const isDisabled = !canTakeThis || !canUse;
    const unavailableReason = !canTakeThis ? getUnavailableReason(actionType) : '';
    
    return (
      <button
        key={action.id}
        className={`action-btn ${isDisabled ? 'disabled' : ''} ${!canUse ? 'unavailable' : ''} ${!canTakeThis ? 'action-used' : ''}`}
        {...getRulesPressProps(action, action.type === 'USE_FEATURE' ? 'feature' : 'action', isDisabled, () => onAction(action.type, action))}
        title={unavailableReason || action.description || action.name}
      >
        <span className="action-icon">{action.icon}</span>
        <span className="action-name">{action.name}</span>
        {extraInfo && <span className="action-extra">{extraInfo}</span>}
        {!canTakeThis && <span className="action-used-indicator">✓</span>}
      </button>
    );
  };
  
  // Render attack button with bonus info
  const renderAttackButton = (attack) => {
    const bonusStr = attack.attackBonus >= 0 ? `+${attack.attackBonus}` : attack.attackBonus;
    // Off-hand attacks use bonus action, main attacks use action
    const actionType = attack.actionType || (attack.hand === 'offHand' ? 'bonus' : 'action');
    const canTakeThis = canTakeActionOfType(actionType);
    const isDisabled = !canTakeThis;
    const unavailableReason = !canTakeThis ? getUnavailableReason(actionType) : '';
    
    return (
      <button
        key={attack.id}
        className={`action-btn attack-btn ${isDisabled ? 'disabled' : ''} ${!canTakeThis ? 'action-used' : ''}`}
        {...getRulesPressProps(attack, 'action', isDisabled, () => onAction(attack.type, attack))}
        title={unavailableReason || attack.description}
      >
        <span className="action-icon">{attack.icon}</span>
        <div className="action-details">
          <span className="action-name">{attack.name}</span>
          <span className="action-stats">{bonusStr} • {attack.damageDice}</span>
        </div>
        {!canTakeThis && <span className="action-used-indicator">✓</span>}
      </button>
    );
  };
  
  // Render spell button with slot info and proper icons
  const renderSpellButton = (spell, isCantrip = false) => {
    const scriptoriumUses = spell._scriptoriumUsesRemaining ?? spell.spell?._scriptoriumUsesRemaining ?? 0;
    const isScriptoriumSpell = spell._castFromScriptorium === true || spell.spell?._castFromScriptorium === true;
    const hasScriptoriumCast = isScriptoriumSpell && scriptoriumUses > 0;
    const canCastThis = spell.spellLevel === 0 || (isScriptoriumSpell
      ? hasScriptoriumCast
      : canCastSpell(character, spell.spellLevel));
    const slotInfo = spell.spellLevel > 0 ? getSpellSlotDisplay(spell.spellLevel) : null;
    const iconPath = spell.spell ? getSpellIcon(spell.spell) : null;
    
    // Check action type from spell casting time
    const actionType = spell.actionType || 'action';
    const canTakeThis = canTakeActionOfType(actionType);
    const isDisabled = !canTakeThis || !canCastThis;
    const unavailableReason = !canTakeThis ? getUnavailableReason(actionType) : (!canCastThis ? 'No spell slots available' : '');
    
    return (
      <button
        key={spell.id}
        className={`action-btn ${isCantrip ? 'cantrip-btn' : 'spell-btn'} ${isDisabled ? 'disabled' : ''} ${!canCastThis ? 'unavailable' : ''} ${!canTakeThis ? 'action-used' : ''}`}
        {...getRulesPressProps(spell, 'spell', isDisabled, () => onAction(spell.type, spell))}
        title={unavailableReason || spell.description}
      >
        <div className="action-spell-icon-container">
          {iconPath ? (
            <>
              <img 
                src={iconPath}
                alt={spell.name}
                className="action-spell-icon-img"
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) {
                    e.target.nextSibling.style.display = 'flex';
                  }
                }}
              />
              <span className="action-spell-icon-fallback" style={{display: 'none'}}>
                {spell.icon}
              </span>
            </>
          ) : (
            <span className="action-spell-icon-fallback">{spell.icon}</span>
          )}
        </div>
        <div className="action-details">
          <span className="action-name">{spell.name}</span>
          <span className="action-meta">
            {spell.spellLevel > 0 && slotInfo && (
              <span className="spell-slots">L{spell.spellLevel} ({slotInfo.current}/{slotInfo.max})</span>
            )}
            {isScriptoriumSpell && (
              <span className="spell-tag">Scriptorium {scriptoriumUses}/1</span>
            )}
            {spell.concentration && <span className="spell-tag conc">C</span>}
            {actionType === 'bonus' && <span className="spell-tag bonus">B</span>}
            {actionType === 'reaction' && <span className="spell-tag reaction">R</span>}
          </span>
        </div>
        {!canTakeThis && <span className="action-used-indicator">✓</span>}
      </button>
    );
  };
  
  // Render feature button with uses
  const renderFeatureButton = (feature) => {
    const canUse = canUseFeature(feature.feature || feature);
    const usesInfo = feature.uses ? `${feature.uses.current}/${feature.uses.max}` : null;
    
    // Check action type
    const actionType = feature.actionType || 'action';
    const canTakeThis = canTakeActionOfType(actionType);
    const isDisabled = !canTakeThis || !canUse;
    const unavailableReason = !canTakeThis ? getUnavailableReason(actionType) : (!canUse ? 'No uses remaining' : '');
    
    return (
      <button
        key={feature.id}
        className={`action-btn feature-btn ${isDisabled ? 'disabled' : ''} ${!canUse ? 'unavailable' : ''} ${!canTakeThis ? 'action-used' : ''}`}
        {...getRulesPressProps(feature, 'feature', isDisabled, () => onAction(feature.type, feature))}
        title={unavailableReason || feature.description}
      >
        <span className="action-icon">{feature.icon}</span>
        <div className="action-details">
          <span className="action-name">{feature.name}</span>
          {usesInfo && <span className="action-uses">{usesInfo}</span>}
          {actionType === 'bonus' && <span className="action-type-badge">B</span>}
          {actionType === 'reaction' && <span className="action-type-badge">R</span>}
        </div>
        {!canTakeThis && <span className="action-used-indicator">✓</span>}
      </button>
    );
  };
  
  return (
    <div className="actions-tab-content">
      {/* Action Economy Status Bar - Shows what's available/used */}
      {canAct && (
        <div className="action-economy-status" data-tutorial-id="action-economy">
          <div className={`economy-indicator ${actionUsed ? 'used' : 'available'}`} title={actionUsed ? 'Action used' : 'Action available'}>
            <span className="economy-icon">⚔️</span>
            <span className="economy-label">Action</span>
            {actionUsed && <span className="economy-check">✓</span>}
          </div>
          <div className={`economy-indicator ${bonusActionUsed ? 'used' : 'available'}`} title={bonusActionUsed ? 'Bonus action used' : 'Bonus action available'}>
            <span className="economy-icon">⚡</span>
            <span className="economy-label">Bonus</span>
            {bonusActionUsed && <span className="economy-check">✓</span>}
          </div>
          <div className={`economy-indicator movement ${movementRemaining <= 0 ? 'used' : 'available'}`} title={`Movement: ${movementRemaining}/${movementMax} ft`}>
            <span className="economy-icon">🏃</span>
            <span className="economy-label">{movementRemaining}ft</span>
          </div>
        </div>
      )}
      
      {/* Movement Button - Always at top */}
      <div className="actions-section movement-section">
        <button
          className={`action-btn move-btn ${!canMove ? 'disabled' : ''} ${movementRemaining <= 0 ? 'action-used' : ''}`}
          onClick={() => onAction('MOVE')}
          disabled={!canMove}
          title={movementRemaining <= 0 ? 'No movement remaining' : `Click to enable movement mode. ${movementRemaining}/${movementMax} ft remaining.`}
          data-tutorial-id="movement-button"
        >
          <span className="action-icon">🏃</span>
          <div className="action-details">
            <span className="action-name">Move</span>
            <span className="action-stats">{movementRemaining}/{movementMax} ft remaining</span>
          </div>
          {movementRemaining <= 0 && <span className="action-used-indicator">✓</span>}
        </button>
      </div>
      
      {/* Ground Items / Pickup Section - Shows when standing on items */}
      {itemsAtPosition.length > 0 && (
        <div className="actions-section pickup-section" data-tutorial-id="pickup-section">
          <div className="actions-section-title">
            <span className="section-icon">📦</span> Pick Up Items
          </div>
          <div className="actions-list pickup-list">
            {itemsAtPosition.map(item => (
              <button
                key={item.id}
                className="action-btn pickup-btn"
                onClick={() => handlePickup(item)}
                title={`Pick up ${item.name}`}
              >
                <span className="action-icon">{item.icon || getItemTypeIcon(item.type)}</span>
                <div className="action-details">
                  <span className="action-name">{item.name}</span>
                  <span className="action-meta">
                    {item.damage && <span className="item-stat">Dmg: {item.damage}</span>}
                    {item.acBonus && <span className="item-stat">AC +{item.acBonus}</span>}
                    {item.healing && <span className="item-stat">Heal: {item.healing}</span>}
                    {!item.damage && !item.acBonus && !item.healing && (
                      <span className="item-type">{item.type || 'Item'}</span>
                    )}
                  </span>
                </div>
                <span className="pickup-action-label">Pick Up</span>
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Quick Actions Bar - Enhanced with functionality */}
      <div className="quick-actions-bar-container" data-tutorial-id="quick-actions">
        <div className="quick-actions-header">
          <span className="quick-actions-title">⚡ Quick Actions</span>
          <button 
            className="quick-actions-popout-btn"
            onClick={() => setShowQuickbarPopout(true)}
            title="Pop out quickbar"
          >
            📤 Pop Out
          </button>
        </div>
        <div className="quick-actions-bar">
          {quickSlots.map((action, idx) => (
            <QuickActionSlot
              key={idx}
              index={idx}
              action={action}
              onUse={handleQuickSlotUse}
              onLongPress={handleSlotLongPress}
              isCurrentTurn={canAct}
              turnState={turnState}
            />
          ))}
        </div>
      </div>
      
      {/* Action Selection Modal */}
      <ActionSelectionModal
        isOpen={showActionSelection !== null}
        onClose={() => setShowActionSelection(null)}
        onSelect={(action) => handleSlotAssign(showActionSelection, action)}
        actions={actions}
        slotIndex={showActionSelection}
        isRotated={isRotated}
        currentAction={showActionSelection !== null ? quickSlots[showActionSelection] : null}
        corner={corner}
        popupId={`quick-action-${character?.id || 'default'}-${corner}`}
      />
      
      {/* Floating Quickbar (Pop-out) */}
      <FloatingQuickbar
        isOpen={showQuickbarPopout}
        onClose={() => setShowQuickbarPopout(false)}
        quickSlots={quickSlots}
        onSlotUse={handleQuickSlotUse}
        onSlotAssign={handleSlotAssign}
        actions={actions}
        isCurrentTurn={canAct}
        isRotated={isRotated}
        corner={corner}
        characterName={character?.name}
        characterId={character?.id}
        turnState={turnState}
      />
      
      {/* Attacks Section */}
      {actions.attacks.length > 0 && (
        <div className="actions-section" data-tutorial-id="attacks-section">
          <div className="actions-section-title">
            <span className="section-icon">⚔️</span> Attacks
          </div>
          <div className="actions-list">
            {actions.attacks.map(attack => renderAttackButton(attack))}
          </div>
        </div>
      )}
      
      {/* Cantrips Section */}
      {actions.cantrips.length > 0 && (
        <div className="actions-section" data-tutorial-id="cantrips-section">
          <div className="actions-section-title">
            <span className="section-icon">✨</span> Cantrips
          </div>
          <div className="actions-list">
            {actions.cantrips.map(cantrip => renderSpellButton(cantrip, true))}
          </div>
        </div>
      )}
      
      {/* Spells Section */}
      {actions.spells.length > 0 && (
        <div className="actions-section" data-tutorial-id="action-spells-section">
          <div className="actions-section-title">
            <span className="section-icon">📖</span> Spells
            {character?.spellcasting?.spellSlots && (
              <span className="spell-slots-summary">
                {Object.entries(character.spellcasting.spellSlots).map(([level, slot]) => {
                  const current = slot.current !== undefined ? slot.current : slot;
                  const max = slot.max !== undefined ? slot.max : slot;
                  if (max === 0) return null;
                  return (
                    <span key={level} className={`slot-indicator ${current === 0 ? 'empty' : ''}`}>
                      {level}:{current}
                    </span>
                  );
                })}
              </span>
            )}
          </div>
          <div className="actions-list">
            {actions.spells.map(spell => renderSpellButton(spell, false))}
          </div>
        </div>
      )}
      
      {/* Class Features Section */}
      {actions.features.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">⭐</span> Features
          </div>
          <div className="actions-list">
            {actions.features.map(feature => renderFeatureButton(feature))}
          </div>
        </div>
      )}
      
      {/* Bonus Actions Section */}
      {(actions.bonus.length > 0 || gauntletBonusActions.length > 0) && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">⚡</span> Bonus Actions
          </div>
          <div className="actions-grid">
            {actions.bonus.map(action => {
              if (action.type === 'CAST_SPELL') return renderSpellButton(action);
              if (action.type === 'USE_FEATURE') return renderFeatureButton(action);
              return renderActionButton(action);
            })}
            {gauntletBonusActions.map(action => renderActionButton(action))}
          </div>
        </div>
      )}
      
      {/* Reactions Section */}
      {actions.reactions.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">↩️</span> Reactions
          </div>
          <div className="actions-grid">
            {actions.reactions.map(action => {
              if (action.type === 'CAST_SPELL') return renderSpellButton(action);
              if (action.type === 'USE_FEATURE') return renderFeatureButton(action);
              return renderActionButton(action);
            })}
          </div>
        </div>
      )}
      
      {/* Standard Actions Section - Collapsible */}
      <div className="actions-section standard-actions" data-tutorial-id="standard-actions">
        <div className="actions-section-title">
          <span className="section-icon">▶️</span> Standard Actions
          {actionUsed && <span className="section-status used">(Action Used)</span>}
        </div>
        <div className="actions-grid compact">
          {actions.standard.map(action => {
            const actionType = action.actionType || 'action';
            const canTakeThis = canTakeActionOfType(actionType);
            const unavailableReason = !canTakeThis ? getUnavailableReason(actionType) : '';
            
            return (
              <button
                key={action.id}
                className={`action-btn standard-btn ${!canTakeThis ? 'disabled action-used' : ''}`}
                {...getRulesPressProps(action, 'action', !canTakeThis, () => onAction(action.type, action))}
                title={unavailableReason || action.description}
              >
                <span className="action-icon">{action.icon}</span>
                <span className="action-name">{action.name}</span>
                {!canTakeThis && <span className="action-used-indicator">✓</span>}
              </button>
            );
          })}
        </div>
      </div>
      
      {/* End Turn */}
      <button
        className={`end-turn-btn ${allActionsExhausted ? 'highlighted' : ''}`}
        onClick={() => onAction('END_TURN')}
        title={allActionsExhausted ? 'All actions used - End your turn' : 'End your turn (you still have actions available)'}
        data-tutorial-id="end-turn"
      >
        ⏹️ End Turn
        {allActionsExhausted && <span className="end-turn-ready">Ready!</span>}
      </button>

      {rulesEntry && (
        <CompendiumItemWindow
          item={rulesEntry.item}
          category={rulesEntry.category}
          onClose={() => setRulesEntry(null)}
          compact={true}
          hudCorner={corner}
          rotated={isRotated}
          anchorRef={hudRef}
          matchAnchorSize={true}
        />
      )}

      {character?.strongholdCombat && (
        <div className="actions-section stronghold-combat-section">
          <div className="actions-section-title">Stronghold Gifts</div>
          <div className="actions-list">
            {character.strongholdCombat.training && character.strongholdCombat.trainingUses > 0 && (
              <button
                type="button"
                className="action-btn"
                onClick={() => dispatch({
                  type: 'ACTIVATE_STRONGHOLD_COMBAT_ABILITY',
                  payload: { characterId: character.id, ability: 'training' }
                })}
              >
                <span className="action-icon">SH</span>
                <div className="action-details">
                  <span className="action-name">{character.strongholdCombat.training} training</span>
                  <span className="action-stats">{character.strongholdCombat.trainingUses} use(s)</span>
                </div>
              </button>
            )}
            {character.strongholdCombat.empowerSpellUses > 0 && (
              <div className="stronghold-empower-actions">
                {[
                  ['save-dc', 'Empower DC'],
                  ['spell-attack', 'Empower Attack'],
                  ['upcast', 'Free Upcast']
                ].map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    className="action-btn"
                    onClick={() => dispatch({
                      type: 'ACTIVATE_STRONGHOLD_COMBAT_ABILITY',
                      payload: { characterId: character.id, ability: 'empowerSpell', mode }
                    })}
                  >{label}</button>
                ))}
              </div>
            )}
            {(strongholdBattleUsage.sharedAdvantageAttacks || 0) > 0 && (
              <button
                type="button"
                className="action-btn"
                onClick={() => useSharedStrongholdGift('sharedAdvantageAttacks', 'sharedAttackAdvantage', 'Practiced Strike')}
              >
                <span className="action-icon">TR</span>
                <div className="action-details">
                  <span className="action-name">Practiced Strike</span>
                  <span className="action-stats">Advantage, {strongholdBattleUsage.sharedAdvantageAttacks} shared</span>
                </div>
              </button>
            )}
            {(strongholdBattleUsage.sharedRerolls || 0) > 0 && (
              <button
                type="button"
                className="action-btn"
                onClick={() => useSharedStrongholdGift('sharedRerolls', 'oathReroll', 'Oath Reroll')}
              >
                <span className="action-icon">OA</span>
                <div className="action-details">
                  <span className="action-name">Oath Reroll</span>
                  <span className="action-stats">Reroll next attack, {strongholdBattleUsage.sharedRerolls} shared</span>
                </div>
              </button>
            )}
            {(strongholdBattleUsage.bardicInspiration || 0) > 0 && character.strongholdCombat.bardicInspirationDie && (
              <button
                type="button"
                className="action-btn"
                onClick={() => useSharedStrongholdGift('bardicInspiration', 'bardicInspiration', 'Bardic Inspiration', character.strongholdCombat.bardicInspirationDie)}
              >
                <span className="action-icon">BI</span>
                <div className="action-details">
                  <span className="action-name">Bardic Inspiration</span>
                  <span className="action-stats">+{character.strongholdCombat.bardicInspirationDie}, {strongholdBattleUsage.bardicInspiration} shared</span>
                </div>
              </button>
            )}
            {character.strongholdCombat.boundHeroRerolls > 0 && (
              <button
                type="button"
                className="action-btn"
                onClick={() => dispatch({
                  type: 'ACTIVATE_STRONGHOLD_COMBAT_ABILITY',
                  payload: { characterId: character.id, ability: 'boundReroll' }
                })}
              >
                <span className="action-icon">PC</span>
                <div className="action-details">
                  <span className="action-name">Bound Covenant</span>
                  <span className="action-stats">Reroll next attack</span>
                </div>
              </button>
            )}
            {character.strongholdCombat.damageRerolls > 0 && (
              <button
                type="button"
                className="action-btn"
                onClick={() => dispatch({
                  type: 'ACTIVATE_STRONGHOLD_COMBAT_ABILITY',
                  payload: { characterId: character.id, ability: 'damageReroll' }
                })}
              >
                <span className="action-icon">DR</span>
                <div className="action-details">
                  <span className="action-name">Champion's Damage Reroll</span>
                  <span className="action-stats">Reroll 1s on next damage roll</span>
                </div>
              </button>
            )}
            {(strongholdBattleUsage.gongSummons || 0) > 0 && (
              <button type="button" className="action-btn" onClick={requestArenaDrop}>
                <span className="action-icon">GO</span>
                <div className="action-details">
                  <span className="action-name">Call Arena Drop</span>
                  <span className="action-stats">{strongholdBattleUsage.gongSummons} shared request</span>
                </div>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ActionsTab;
