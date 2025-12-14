import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { COMBAT_ACTIONS } from '../../systems/CombatSystem';
import { calculateAC, calculateSkillModifier } from '../../models/PlayerCharacter';
import './FantasyHUD.css';

// Icons (unchanged)
const Icons = {
  Chat: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>,
  Initiative: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>,
  Skills: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>,
  Inventory: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>,
  Equipment: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>,
  Actions: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>,
  Move: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>,
  Strike: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="6" y1="3" x2="6" y2="15"></line><circle cx="18" cy="6" r="3"></circle><path d="M6 21v-6"></path><path d="M10 21v-6"></path><path d="M2 21v-6"></path></svg>,
  Shoot: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="22" y1="12" x2="18" y2="12"></line><line x1="6" y1="12" x2="2" y2="12"></line><line x1="12" y1="6" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="18"></line></svg>,
  Rest: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>,
  EndTurn: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><rect x="9" y="9" width="6" height="6"></rect></svg>,
  Fist: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V8Z" /></svg>,
  Settings: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>,
  Close: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
};

// ... (getCharacterActions function remains the same)
const getCharacterActions = (character) => {
  const actions = [];
  actions.push({
    id: 'unarmed_strike',
    action: COMBAT_ACTIONS.STRIKE,
    name: 'Unarmed Strike',
    Icon: Icons.Fist,
    type: 'attack',
    tooltip: 'Melee attack (1 + STR mod damage)',
    range: 1.5,
    isUnarmed: true
  });

  const mainHand = character.inventory?.equipped?.main_hand;
  const offHand = character.inventory?.equipped?.off_hand;

  if (mainHand) {
    actions.push({
      id: `weapon_main_${mainHand.id}`,
      action: mainHand.weaponType === 'ranged' ? COMBAT_ACTIONS.SHOOT : COMBAT_ACTIONS.STRIKE,
      name: mainHand.name,
      Icon: mainHand.weaponType === 'ranged' ? Icons.Shoot : Icons.Strike,
      type: 'attack',
      tooltip: `${mainHand.name} (${mainHand.damage} ${mainHand.damageType})`,
      range: mainHand.range || (mainHand.weaponType === 'ranged' ? 60 : 1.5),
      weapon: mainHand
    });
  }

  if (offHand && offHand.type === 'weapon') {
    actions.push({
      id: `weapon_off_${offHand.id}`,
      action: offHand.weaponType === 'ranged' ? COMBAT_ACTIONS.SHOOT : COMBAT_ACTIONS.STRIKE,
      name: offHand.name + ' (Off)',
      Icon: offHand.weaponType === 'ranged' ? Icons.Shoot : Icons.Strike,
      type: 'attack',
      tooltip: `${offHand.name} (Bonus Action)`,
      range: offHand.range || (offHand.weaponType === 'ranged' ? 60 : 1.5),
      weapon: offHand,
      isOffhand: true
    });
  }

  let actionSpells = [];
  if (character.spellcasting?.knownSpells) {
      const knownMap = new Map(character.spellcasting.knownSpells.map(s => [s.id, s]));
      
      // Check if we have prepared spells (array of strings or objects)
      if (character.spellcasting.preparedSpells && character.spellcasting.preparedSpells.length > 0) {
          if (typeof character.spellcasting.preparedSpells[0] === 'string') {
              // It's a list of IDs
              actionSpells = character.spellcasting.preparedSpells
                  .map(id => knownMap.get(id))
                  .filter(s => s);
          } else {
              // It's already objects
              actionSpells = character.spellcasting.preparedSpells;
          }
      } else {
          // Fallback to known spells if prepared list is empty or missing
          // This covers cases where data might be migrated or not yet set
          actionSpells = character.spellcasting.knownSpells;
      }
  }

  actionSpells.forEach(spell => {
      actions.push({
          id: `spell_${spell.id}`,
          action: 'CAST_SPELL',
          name: spell.name,
          Icon: () => <span style={{ fontSize: '20px' }}>✨</span>,
          type: 'spell',
          tooltip: `${spell.level > 0 ? 'Level ' + spell.level : 'Cantrip'} - ${spell.range}`,
          spell: spell
      });
  });

  const standardActions = [
      { id: 'grapple', action: 'GRAPPLE', name: 'Grapple', Icon: Icons.Fist, type: 'special', tooltip: 'Special melee attack to grab foe' },
      { id: 'shove', action: 'SHOVE', name: 'Shove', Icon: Icons.Fist, type: 'special', tooltip: 'Push target 5ft or knock prone' },
      { id: 'dash', action: 'DASH', name: 'Dash', Icon: Icons.Move, type: 'movement', tooltip: 'Double movement speed' },
      { id: 'disengage', action: 'DISENGAGE', name: 'Disengage', Icon: Icons.Move, type: 'movement', tooltip: 'Prevent opportunity attacks' },
      { id: 'dodge', action: 'DODGE', name: 'Dodge', Icon: Icons.Equipment, type: 'defense', tooltip: 'Attackers have disadvantage' },
      { id: 'hide', action: 'HIDE', name: 'Hide', Icon: Icons.Initiative, type: 'utility', tooltip: 'Stealth check to hide' },
      { id: 'help', action: 'HELP', name: 'Help', Icon: Icons.Chat, type: 'utility', tooltip: 'Give advantage to ally' },
      { id: 'ready', action: 'READY', name: 'Ready', Icon: Icons.Initiative, type: 'utility', tooltip: 'Hold action for trigger' },
  ];

  actions.push(...standardActions);

  // Showboat Action for Gauntlet Mode
  // We can't access state directly here easily without prop drilling,
  // but FantasyCharacterHUD receives state via useGame hook inside component.
  // The getCharacterActions is outside.
  // We'll add a generic 'Showboat' here, or add it inside the component.
  // Let's add it here and filter it out later if not in gauntlet mode,
  // OR rely on the fact that showing an extra action isn't harmful.
  // Ideally, passing a flag 'isGauntlet' to getCharacterActions would be best.
  actions.push({
      id: 'showboat',
      action: 'SHOWBOAT',
      name: 'Showboat',
      Icon: () => <span style={{fontSize:'20px'}}>🎭</span>,
      type: 'utility',
      tooltip: 'Perform for the crowd (Bonus Action)'
  });

  if (character.features) {
      character.features.forEach(feature => {
          const desc = feature.description?.toLowerCase() || '';
          if (desc.includes('action') || feature.activationType) {
             actions.push({
                 id: `feat_${feature.id}`,
                 action: 'USE_FEATURE',
                 name: feature.name,
                 Icon: () => <span style={{ fontSize: '20px' }}>⚡</span>,
                 type: 'feature',
                 tooltip: feature.description,
                 feature: feature
             });
          }
      });
  }

  actions.push({
      id: 'rest',
      action: COMBAT_ACTIONS.REST,
      name: 'Short Rest',
      Icon: Icons.Rest,
      type: 'utility',
      tooltip: 'Spend Hit Dice to heal'
  });

  actions.push({
      id: 'end_turn',
      action: 'END_TURN',
      name: 'End Turn',
      Icon: Icons.EndTurn,
      type: 'system',
      tooltip: 'End your turn'
  });

  return actions;
};

const TabButton = ({ icon, label, active, onClick }) => (
  <button
    className={`hud-tab-button ${active ? 'active' : ''}`}
    onClick={onClick}
    title={label}
  >
    <span className="hud-tab-icon">{icon}</span>
  </button>
);

const StatBadge = ({ label, value, color }) => (
  <div className="stat-badge" style={{ borderColor: color }}>
    <span style={{ color: '#aaa', marginRight: '4px' }}>{label}</span>
    <span style={{ color: color || 'white', fontWeight: 'bold' }}>{value}</span>
  </div>
);

const HUDSettingsModal = ({ corner, character, onClose, updateSettings }) => {
  const { state } = useGame();
  const currentSettings = state.hudSettings?.[corner] || {};
  const [uiColor, setUiColor] = useState(currentSettings.color || 'rgba(15, 15, 20, 0.65)');
  const [diceMode, setDiceMode] = useState(currentSettings.diceMode || 'digital');
  const [rollMode, setRollMode] = useState(currentSettings.rollMode || 'auto');
  const [selectedCharId, setSelectedCharId] = useState(character ? character.id : '');

  const colors = [
    'rgba(15, 15, 20, 0.65)', // Default Dark
    'rgba(60, 20, 20, 0.65)', // Red
    'rgba(20, 60, 20, 0.65)', // Green
    'rgba(20, 20, 60, 0.65)', // Blue
    'rgba(60, 50, 10, 0.65)', // Gold
  ];

  const handleSave = () => {
    updateSettings(corner, {
      color: uiColor,
      diceMode,
      rollMode,
      assignedCharacterId: selectedCharId
    });
    onClose();
  };

  return (
    <div className="hud-settings-modal" onClick={(e) => e.stopPropagation()}>
      <div className="hud-settings-header">
        <h3>HUD Settings</h3>
        <button onClick={onClose} className="hud-icon-button"><Icons.Close /></button>
      </div>

      <div className="hud-settings-section">
        <label>Assigned Character</label>
        <select value={selectedCharId} onChange={(e) => setSelectedCharId(e.target.value)}>
          {Array.from(state.playerCharacters.values()).map(char => (
            <option key={char.id} value={char.id}>{char.name}</option>
          ))}
        </select>
      </div>

      <div className="hud-settings-section">
        <label>UI Tint</label>
        <div className="color-picker">
          {colors.map(color => (
            <div
              key={color}
              className={`color-swatch ${uiColor === color ? 'selected' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => setUiColor(color)}
            />
          ))}
        </div>
      </div>

      <div className="hud-settings-section">
        <label>Dice Mode</label>
        <div className="toggle-row">
          <button
            className={diceMode === 'digital' ? 'active' : ''}
            onClick={() => setDiceMode('digital')}
          >Digital Dice</button>
          <button
            className={diceMode === 'real' ? 'active' : ''}
            onClick={() => setDiceMode('real')}
          >Real Dice</button>
        </div>
      </div>

      {diceMode === 'real' && (
        <div className="hud-settings-section">
          <label>Manual Roll Input</label>
          <select value={rollMode} onChange={(e) => setRollMode(e.target.value)}>
            <option value="auto">Auto-add Bonus (Input raw die roll)</option>
            <option value="manual">Manual Total (Input final result)</option>
          </select>
        </div>
      )}

      <div className="hud-settings-footer">
        <button className="save-button" onClick={handleSave}>Save</button>
      </div>
    </div>
  );
};

const ManualRollPopup = ({ title, modifier, diceNotation, calculationMode, onConfirm, onCancel }) => {
  // Determine default start value based on dice notation (e.g., "1d20" -> 10, "1d8" -> 4)
  const getStartValue = (notation) => {
    if (!notation) return 10;
    const match = notation.match(/d(\d+)/);
    if (match) {
      const sides = parseInt(match[1]);
      return Math.ceil(sides / 2);
    }
    return 10;
  };

  const [value, setValue] = useState(getStartValue(diceNotation));

  const handleConfirm = () => {
    // If mode is 'auto', we treat 'value' as the raw roll.
    // If mode is 'manual', we treat 'value' as the total.
    // The caller needs to know which it is, or we perform calculation here.
    // Actually, standard logic is usually: Roll + Mod = Total.
    // If auto: Result = value + modifier.
    // If manual: Result = value.
    let finalTotal = value;
    let rawRoll = value;

    if (calculationMode === 'auto') {
      finalTotal = value + modifier;
    } else {
      // In manual mode, we don't know the raw roll easily if it was a total,
      // but for logging we might just say "Manual Total: X".
      rawRoll = null;
    }

    onConfirm({
      total: finalTotal,
      raw: rawRoll,
      mode: calculationMode,
      modifier: modifier
    });
  };

  return (
    <div className="manual-roll-popup" onClick={(e) => e.stopPropagation()}>
      <div className="manual-roll-header">
        <h4>Manual Roll Required</h4>
      </div>
      <div className="manual-roll-content">
        <div className="roll-info">
          <span className="roll-title">{title}</span>
          <span className="roll-dice">{diceNotation || 'd20'}</span>
        </div>

        {calculationMode === 'auto' && (
          <div className="modifier-hint">
            Add Modifier: <strong>{modifier >= 0 ? '+' : ''}{modifier}</strong>
          </div>
        )}

        <div className="roll-input-area">
          <button onClick={() => setValue(v => v - 1)}>-</button>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(parseInt(e.target.value) || 0)}
          />
          <button onClick={() => setValue(v => v + 1)}>+</button>
        </div>

        <div className="result-preview">
          {calculationMode === 'auto' ? (
            <span>Total: <strong>{value + modifier}</strong></span>
          ) : (
            <span>Total: <strong>{value}</strong></span>
          )}
        </div>
      </div>
      <div className="manual-roll-footer">
        <button className="cancel-button" onClick={onCancel}>Cancel</button>
        <button className="confirm-button" onClick={handleConfirm}>Confirm</button>
      </div>
    </div>
  );
};

const FantasyCharacterHUD = ({ character, corner }) => {
  const { state, dispatch, updateHudPosition, toggleMenu, setMenuOrientation, animationManager, updateHudSettings } = useGame();
  const [activeTab, setActiveTab] = useState('actions');
  const [isDraggingHud, setIsDraggingHud] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showSettings, setShowSettings] = useState(false);
  const [manualRollData, setManualRollData] = useState(null); // { type, modifier, notation, onComplete }

  const hudRef = useRef(null);
  const contentAreaRef = useRef(null);

  // HUD Instance Settings (from context or defaults)
  const hudSettings = state.hudSettings?.[corner] || {};
  const assignedCharId = hudSettings.assignedCharacterId;

  // Find the actual character object if it was reassigned
  const activeCharacter = assignedCharId
    ? state.playerCharacters.get(assignedCharId)
    : null;

  const isCurrentTurn = activeCharacter && (state.combatState === 'active' || state.combatState === 'rolling_initiative') &&
                        state.turnOrder[state.currentTurnIndex]?.id === activeCharacter.id;

  const customPosition = activeCharacter ? state.hudPositions[activeCharacter.id] : null;
  const isFlipped = (activeCharacter && state.hudFlipped[activeCharacter.id]) || corner.includes('top');

  // Dragging Logic
  useEffect(() => {
    if (isDraggingHud && activeCharacter) {
      const handleMouseMove = (e) => {
        if (hudRef.current) {
          const newX = e.clientX - dragOffset.x;
          const newY = e.clientY - dragOffset.y;
          hudRef.current.style.left = `${newX}px`;
          hudRef.current.style.top = `${newY}px`;
          hudRef.current.style.right = 'auto';
          hudRef.current.style.bottom = 'auto';
        }
      };

      const handleMouseUp = (e) => {
        if (hudRef.current && activeCharacter) {
          const rect = hudRef.current.getBoundingClientRect();
          updateHudPosition(activeCharacter.id, rect.left, rect.top);
        }
        setIsDraggingHud(false);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDraggingHud, dragOffset, activeCharacter, updateHudPosition]);

  // Listen for character data changes to auto-update HUD
  useEffect(() => {
    if (!activeCharacter) return;

    // Update HUD when character data changes
    const checkForUpdates = () => {
      // Force re-render by updating a small state
      const now = Date.now();
      if (activeCharacter.updatedAt && now - activeCharacter.updatedAt < 1000) {
        // Character was updated recently, trigger re-render
        setActiveTab(prev => prev); // Force re-render
      }
    };

    const interval = setInterval(checkForUpdates, 1000);
    return () => clearInterval(interval);
  }, [activeCharacter]);

  const handleMoveHudStart = (e) => {
    e.stopPropagation();
    if (hudRef.current) {
      const rect = hudRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDraggingHud(true);
    }
  };

  const handleFlip = (e) => {
    e.stopPropagation();
    // Make the flip button function as a "flip screen" (TAB button)
    // Access toggleBattlemapRotation from the game context
    dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' });
  };

  const getHudStyle = () => {
    const scale = state.settings.hudScale || 1;
    const scaleDiff = scale - 1;
    
    // Calculate offsets to maintain position when scaling
    const getOffsets = () => {
      if (customPosition) return { x: 0, y: 0 };
      
      const baseOffset = 20; // Base distance from edges
      const offsetMultiplier = 125; // How much to offset when scaling
      
      switch (corner) {
        case 'top-left':
          return {
            x: baseOffset + (scaleDiff * offsetMultiplier),
            y: baseOffset + (scaleDiff * offsetMultiplier)
          };
        case 'top-right':
          return {
            x: baseOffset + (scaleDiff * offsetMultiplier),
            y: baseOffset + (scaleDiff * offsetMultiplier)
          };
        case 'bottom-left':
          return {
            x: baseOffset + (scaleDiff * offsetMultiplier),
            y: baseOffset + (scaleDiff * offsetMultiplier)
          };
        case 'bottom-right':
          return {
            x: baseOffset + (scaleDiff * offsetMultiplier),
            y: baseOffset + (scaleDiff * offsetMultiplier)
          };
        default:
          return { x: baseOffset, y: baseOffset };
      }
    };

    const offsets = getOffsets();
    const style = {
      opacity: 1 - state.settings.hudTransparency,
      transform: `scale(${scale}) ${isFlipped ? 'rotate(180deg)' : ''}`,
      transformOrigin: 'center',
      // Apply custom color setting if exists
      '--hud-glass-bg': hudSettings.color || 'rgba(15, 15, 20, 0.65)'
    };

    if (customPosition) {
      style.left = `${customPosition.x}px`;
      style.top = `${customPosition.y}px`;
    } else {
      if (corner === 'top-left') { style.top = `${offsets.y}px`; style.left = `${offsets.x}px`; }
      if (corner === 'top-right') { style.top = `${offsets.y}px`; style.right = `${offsets.x}px`; }
      if (corner === 'bottom-left') { style.bottom = `${offsets.y}px`; style.left = `${offsets.x}px`; }
      if (corner === 'bottom-right') { style.bottom = `${offsets.y}px`; style.right = `${offsets.x}px`; }
    }

    return style;
  };

  // Remove the placeholder HUD and always show the main interface
  // The "Assign Character" option will now be in the Actions tab

  // Intercept logic for Manual Rolls
  const requestManualRoll = (type, modifier, notation, onComplete) => {
    setManualRollData({
      title: type,
      modifier,
      diceNotation: notation,
      calculationMode: hudSettings.rollMode || 'auto',
      onComplete
    });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'chat':
        return <ChatTabContent character={activeCharacter} state={state} />;
      case 'initiative':
        return <InitiativeTabContent character={activeCharacter} state={state} />;
      case 'skills':
        return <SkillsTabContent
          character={activeCharacter}
          dispatch={dispatch}
          settings={hudSettings}
          requestManualRoll={requestManualRoll}
        />;
      case 'inventory':
        return <InventoryTabContent character={activeCharacter} />;
      case 'equipment':
        return <EquipmentTabContent character={activeCharacter} />;
      case 'actions':
      default:
        return <ActionsTabContent
                 character={activeCharacter}
                 dispatch={dispatch}
                 isCurrentTurn={isCurrentTurn}
                 state={state}
                 animationManager={animationManager}
                 corner={corner}
                 onAssignCharacter={() => setShowSettings(true)}
               />;
    }
  };

  return (
    <div
      ref={hudRef}
      className={`fantasy-hud ${corner} ${isCurrentTurn ? 'active-turn' : ''}`}
      style={getHudStyle()}
    >
      {/* Control Buttons */}
      <button className="hud-control-btn hud-flip-btn" onClick={handleFlip} title="Flip HUD">↻</button>
      <button className="hud-control-btn hud-move-btn" onMouseDown={handleMoveHudStart} title="Move HUD">✥</button>
      <button className="hud-control-btn hud-settings-btn" onClick={() => setShowSettings(true)} title="Settings"><Icons.Settings /></button>

      {/* Modals */}
      {showSettings && (
        <HUDSettingsModal
          corner={corner}
          character={activeCharacter}
          onClose={() => setShowSettings(false)}
          updateSettings={updateHudSettings}
        />
      )}

      {manualRollData && (
        <ManualRollPopup
          title={manualRollData.title}
          modifier={manualRollData.modifier}
          diceNotation={manualRollData.diceNotation}
          calculationMode={manualRollData.calculationMode}
          onCancel={() => setManualRollData(null)}
          onConfirm={(result) => {
            setManualRollData(null);
            manualRollData.onComplete(result);
          }}
        />
      )}

      <div className="hud-top-bar">
        <div className="hud-char-info">
          <div className="hud-portrait-frame">
            <img src={activeCharacter?.images?.token || activeCharacter?.tokenPath || activeCharacter?.portraitPath || '/assets/portraits/default.png'} alt={activeCharacter?.name || 'No Character'} />
          </div>
          <div className="hud-char-details">
            <div className="hud-char-name">{activeCharacter?.name || 'No Character Assigned'}</div>
            <div className="hud-char-stats">
              {activeCharacter ? (
                <>
                  <StatBadge label="HP" value={`${activeCharacter.hitPoints?.current || 0}/${activeCharacter.hitPoints?.max || 0}`} color="#ff4a4a" />
                  <StatBadge label="AC" value={calculateAC(activeCharacter)} color="#4aa3ff" />
                </>
              ) : (
                <StatBadge label="Status" value="Unassigned" color="#888888" />
              )}
            </div>
          </div>
        </div>
        <div className="hud-status-icons">
          {activeCharacter?.statusEffects?.map((effect, i) => (
             <div key={i} title={effect.name}>⚠️</div>
          ))}
        </div>
      </div>

      <div className="hud-content-area" ref={contentAreaRef}>
        {renderTabContent()}
      </div>

      <div className="hud-tab-bar">
        <TabButton icon={<Icons.Chat />} label="Chat" active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} />
        <TabButton icon={<Icons.Initiative />} label="Initiative" active={activeTab === 'initiative'} onClick={() => setActiveTab('initiative')} />
        <TabButton icon={<Icons.Skills />} label="Skills" active={activeTab === 'skills'} onClick={() => setActiveTab('skills')} />
        <TabButton icon={<Icons.Inventory />} label="Inventory" active={activeTab === 'inventory'} onClick={() => setActiveTab('inventory')} />
        <TabButton icon={<Icons.Equipment />} label="Equipment" active={activeTab === 'equipment'} onClick={() => setActiveTab('equipment')} />
        <TabButton icon={<Icons.Actions />} label="Actions" active={activeTab === 'actions'} onClick={() => setActiveTab('actions')} />
      </div>
    </div>
  );
};

const SKILLS_CONFIG = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dexterity' },
  { key: 'animalHandling', label: 'Animal Handling', ability: 'wisdom' },
  { key: 'arcana', label: 'Arcana', ability: 'intelligence' },
  { key: 'athletics', label: 'Athletics', ability: 'strength' },
  { key: 'deception', label: 'Deception', ability: 'charisma' },
  { key: 'history', label: 'History', ability: 'intelligence' },
  { key: 'insight', label: 'Insight', ability: 'wisdom' },
  { key: 'intimidation', label: 'Intimidation', ability: 'charisma' },
  { key: 'investigation', label: 'Investigation', ability: 'intelligence' },
  { key: 'medicine', label: 'Medicine', ability: 'wisdom' },
  { key: 'nature', label: 'Nature', ability: 'intelligence' },
  { key: 'perception', label: 'Perception', ability: 'wisdom' },
  { key: 'performance', label: 'Performance', ability: 'charisma' },
  { key: 'persuasion', label: 'Persuasion', ability: 'charisma' },
  { key: 'religion', label: 'Religion', ability: 'intelligence' },
  { key: 'sleightOfHand', label: 'Sleight of Hand', ability: 'dexterity' },
  { key: 'stealth', label: 'Stealth', ability: 'dexterity' },
  { key: 'survival', label: 'Survival', ability: 'wisdom' },
];

const ChatTabContent = ({ character, state }) => {
  const [input, setInput] = useState('');
  const messages = state.rightPanel?.chatLogs || [];
  const messagesRef = useRef(null);
  const chatInputRef = useRef(null);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  if (!character) {
    return (
      <div className="chat-tab">
        <div className="chat-messages-list" ref={messagesRef}>
          <div className="chat-message system">Please assign a character to this HUD to access chat functionality.</div>
        </div>
        <div className="chat-input-area">
          <input
              type="text"
              className="chat-input-field"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Assign a character first..."
              disabled
          />
          <button className="chat-send-btn" disabled>Send</button>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-tab">
      <div className="chat-messages-list" ref={messagesRef}>
        {messages.length === 0 && <div className="chat-message system">Welcome to the game session.</div>}
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.type}`}>
            <span className="sender">{msg.sender}:</span>
            {msg.content}
          </div>
        ))}
      </div>
      <div className="chat-input-area" ref={chatInputRef}>
        <input
            type="text"
            className="chat-input-field"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Say something..."
        />
        <button className="chat-send-btn">Send</button>
      </div>
    </div>
  );
};

const InitiativeTabContent = ({ character, state }) => {
  const turnOrder = state.turnOrder || [];
  const initiativeRef = useRef(null);

  if (!character) {
    return (
      <div className="initiative-list">
        <div style={{padding:20, textAlign:'center', color:'#aaa'}}>
          Please assign a character to view initiative.
        </div>
      </div>
    );
  }

  return (
    <div className="initiative-list" ref={initiativeRef}>
        {turnOrder.length === 0 && <div style={{padding:10, textAlign:'center', color:'#aaa'}}>No combat active</div>}
        {turnOrder.map((entity, idx) => (
            <div key={entity.id || idx} className={`initiative-row ${idx === state.currentTurnIndex ? 'active' : ''}`}>
                <div className="init-score">{entity.initiative || '-'}</div>
                <div className="init-name">{entity.name}</div>
                <div className="init-hp-bar">
                    <div className="init-hp-fill" style={{width: `${(entity.hp/entity.maxHp)*100}%`}}></div>
                </div>
            </div>
        ))}
    </div>
  );
};

const SkillsTabContent = ({ character, dispatch, settings, requestManualRoll }) => {
  const [passiveScores, setPassiveScores] = useState({
    perception: 10,
    insight: 10,
    investigation: 10
  });
  const skillsRef = useRef(null);

  // Update passive scores when character changes
  useEffect(() => {
    if (!character) return;

    const updatePassiveScores = () => {
      const perceptionMod = calculateSkillModifier(character, 'perception')?.modifier || 0;
      const insightMod = calculateSkillModifier(character, 'insight')?.modifier || 0;
      const investigationMod = calculateSkillModifier(character, 'investigation')?.modifier || 0;

      setPassiveScores({
        perception: 10 + perceptionMod,
        insight: 10 + insightMod,
        investigation: 10 + investigationMod
      });
    };

    updatePassiveScores();

    // Set up interval to check for character updates
    const interval = setInterval(() => {
      const now = Date.now();
      if (character.updatedAt && now - character.updatedAt < 1000) {
        updatePassiveScores();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [character]);

  if (!character) {
    return (
      <div className="skills-list-container">
        <div style={{ padding: 20, textAlign: 'center', color: '#aaa' }}>
          Please assign a character to view skills.
        </div>
      </div>
    );
  }

  const handleRoll = (skillName, bonus) => {
    const diceMode = settings?.diceMode || 'digital';

    if (diceMode === 'real') {
      requestManualRoll(
        `${skillName.charAt(0).toUpperCase() + skillName.slice(1)} Check`,
        bonus,
        '1d20',
        (result) => {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `${character.name}'s ${skillName} (Manual): ${result.total}`,
              type: 'system',
            },
          });
        }
      );
    } else {
      const d20 = Math.floor(Math.random() * 20) + 1;
      const total = d20 + bonus;
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: character.name,
          content: `Rolled ${skillName}: [${d20}] ${bonus >= 0 ? '+' : ''}${bonus} = ${total}`,
          type: 'system',
        },
      });
    }
  };

  const getProficiencyIndicator = (skill) => {
    if (!skill) return <span className="prof-indicator none" title="Not Proficient"></span>;
    if (skill.expertise) return <span className="prof-indicator expertise" title="Expertise">◆</span>;
    if (skill.proficient) return <span className="prof-indicator proficient" title="Proficient">●</span>;
    return <span className="prof-indicator none" title="Not Proficient">○</span>;
  };

  return (
    <div className="skills-list-container" ref={skillsRef}>
      <div className="skills-list">
        {SKILLS_CONFIG.map((config) => {
          const skillData = calculateSkillModifier(character, config.key);
          const bonus = skillData.modifier;
          const indicator = getProficiencyIndicator(character.skills[config.key]);

          return (
            <div key={config.key} className="skill-row">
              {indicator}
              <span className="skill-name">{config.label}</span>
              <span className="skill-bonus">{bonus >= 0 ? `+${bonus}` : bonus}</span>
              <button className="skill-roll-btn" onClick={() => handleRoll(config.label, bonus)}>
                🎲
              </button>
            </div>
          );
        })}
      </div>
      <div className="passive-skills-section">
        <div className="passive-skill-item">
          <span className="passive-skill-score">{passiveScores.perception}</span>
          <span className="passive-skill-label">Passive Perception</span>
        </div>
        <div className="passive-skill-item">
          <span className="passive-skill-score">{passiveScores.insight}</span>
          <span className="passive-skill-label">Passive Insight</span>
        </div>
        <div className="passive-skill-item">
          <span className="passive-skill-score">{passiveScores.investigation}</span>
          <span className="passive-skill-label">Passive Investigation</span>
        </div>
      </div>
    </div>
  );
};

const InventoryTabContent = ({ character }) => {
    const inventoryRef = useRef(null);

    if (!character) {
        return (
            <div className="inventory-list">
                <div style={{padding:20, textAlign:'center', color:'#aaa'}}>
                    Please assign a character to view inventory.
                </div>
            </div>
        );
    }

    const items = character.inventory?.items || [];
    return (
        <div className="inventory-list" ref={inventoryRef}>
             {items.length === 0 && <div style={{padding:10, textAlign:'center', color:'#aaa'}}>Empty Inventory</div>}
             {items.map((item, i) => (
                 <div key={i} className={`item-row ${item.rarity === 'rare' ? 'rare' : ''}`}>
                     <div className="item-icon">{item.icon || <Icons.Inventory />}</div>
                     <div className="item-details">
                         <div className="item-name">{item.name}</div>
                         <div className="item-qty">x{item.quantity || 1}</div>
                     </div>
                 </div>
             ))}
        </div>
    );
};

const EquipmentTabContent = ({ character }) => {
    const equipmentRef = useRef(null);

    if (!character) {
        return (
            <div className="inventory-list">
                <div style={{padding:20, textAlign:'center', color:'#aaa'}}>
                    Please assign a character to view equipment.
                </div>
            </div>
        );
    }

    const equipped = character.inventory?.equipped || {};
    const slots = ['main_hand', 'off_hand', 'armor', 'head'];

    return (
        <div className="inventory-list" ref={equipmentRef}>
            {slots.map(slot => (
                <div key={slot} className="item-row">
                    <div className="item-icon"><Icons.Equipment /></div>
                    <div className="item-details">
                        <div className="item-name" style={{color:'#aaa', fontSize:'10px', textTransform:'uppercase'}}>{slot.replace('_', ' ')}</div>
                        <div className="item-name">{equipped[slot]?.name || 'Empty'}</div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const ActionsTabContent = ({ character, dispatch, isCurrentTurn, state, animationManager, corner, onAssignCharacter }) => {
    const actions = character ? getCharacterActions(character) : [];
    const actionsRef = useRef(null);

    const handleAction = (actionItem) => {
      if (!isCurrentTurn && character) {
        console.log('Not your turn!');
        return;
      }

      if (actionItem.action === 'END_TURN') {
        dispatch({ type: 'ADVANCE_TURN' });
        return;
      }

      if (actionItem.action === 'ASSIGN_CHARACTER') {
        onAssignCharacter();
        return;
      }

      console.log(`Triggering action: ${actionItem.name} (${actionItem.action})`);

      // Simple passthrough for now.
      // "Real Dice" for Attacks would require integrating into the Targeting System callback loop, which is outside this component's scope.

      switch (actionItem.action) {
          case COMBAT_ACTIONS.MOVE:
              dispatch({
                  type: 'SET_MOVEMENT_MODE',
                  payload: { active: true, characterId: character.id }
              });
              break;

          case COMBAT_ACTIONS.STRIKE:
              dispatch({
                  type: 'SET_TARGETING_MODE',
                  payload: {
                      active: true,
                      attackType: 'melee',
                      characterId: character.id,
                      range: actionItem.range || 1.5
                  }
              });
              break;

          case COMBAT_ACTIONS.SHOOT:
              dispatch({
                  type: 'SET_TARGETING_MODE',
                  payload: {
                      active: true,
                      attackType: 'ranged',
                      characterId: character.id,
                      range: actionItem.range || 60
                  }
              });
              break;

          case 'CAST_SPELL':
              console.log('Cast spell', actionItem.spell);
              dispatch({
                  type: 'INITIATE_SPELL_CAST',
                  payload: {
                      casterId: character.id,
                      caster: character,
                      spell: actionItem.spell,
                      spellLevel: actionItem.spell.level,
                      targetingMode: {
                          type: actionItem.spell.targetType || 'single',
                          range: actionItem.spell.range || 60,
                          aoe: actionItem.spell.areaOfEffect
                      }
                  }
              });
              break;

          case 'GRAPPLE':
          case 'SHOVE':
              dispatch({
                  type: 'SET_TARGETING_MODE',
                  payload: {
                      active: true,
                      attackType: actionItem.action.toLowerCase(),
                      characterId: character.id,
                      range: 1.5
                  }
              });
              break;

          case 'SHOWBOAT':
              // Roll Performance or Acrobatics
              // For simplicity, just roll d20 + CHA mod
              const chaMod = Math.floor((character.abilityScores.charisma.base - 10) / 2);
              const roll = Math.floor(Math.random() * 20) + 1;
              const total = roll + chaMod;

              // Dispatch log
              dispatch({
                  type: 'ADD_LOG',
                  payload: {
                      message: `${character.name} showboats for the crowd! Performance: ${total}`,
                      type: 'action',
                      timestamp: Date.now()
                  }
              });

              // Add Crowd Favor if check is high enough (DC 12?)
              if (total >= 12) {
                   dispatch({ type: 'ADD_CROWD_FAVOR', payload: 10 });
                   dispatch({
                      type: 'ADD_CHAT_MESSAGE',
                      payload: {
                          sender: 'Crowd',
                          text: `The crowd cheers for ${character.name}! (+10 Favor)`,
                          timestamp: Date.now()
                      }
                  });
              } else {
                   dispatch({
                      type: 'ADD_CHAT_MESSAGE',
                      payload: {
                          sender: 'Crowd',
                          text: `The crowd is unimpressed by ${character.name}.`,
                          timestamp: Date.now()
                      }
                  });
              }
              break;

          default:
              console.log('Unknown action type:', actionItem.action);
      }
    };

    // Gauntlet Goal Widget
    const gauntletGoal = character ? state.gauntletState?.goals?.[character.id] : null;

    // If no character, show assign character action
    if (!character) {
        return (
            <div className="actions-container-wrapper">
                <div className="actions-grid">
                    <div
                        className="action-card type-utility"
                        onClick={onAssignCharacter}
                        title="Assign a character to this HUD"
                    >
                        <span className="action-icon">
                            <Icons.Settings />
                        </span>
                        <span className="action-name">Assign Character</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="actions-container-wrapper" ref={actionsRef}>
             {state.gauntletModeActive && gauntletGoal && (
                 <div className="secret-goal-widget">
                     <span className="goal-title">Secret Goal</span>
                     <span className={gauntletGoal.completed ? 'goal-complete' : ''}>
                         {gauntletGoal.text}
                         {gauntletGoal.completed && " ✓"}
                     </span>
                 </div>
             )}
            <div className="actions-grid">
            {actions
              .filter(action => !(action.action === 'SHOWBOAT' && !state.gauntletModeActive))
              .map((action, i) => (
                    <div
                      key={action.id || i}
                      className={`action-card ${!isCurrentTurn ? 'disabled' : ''} type-${action.type}`}
                      onClick={() => handleAction(action)}
                      title={!isCurrentTurn ? "Not your turn" : action.tooltip}
                      style={{ opacity: !isCurrentTurn ? 0.5 : 1, cursor: !isCurrentTurn ? 'not-allowed' : 'pointer' }}
                    >
                        <span className="action-icon">
                            {action.Icon && <action.Icon />}
                        </span>
                        <span className="action-name">{action.name}</span>
                    </div>
            ))}
        </div>
        </div>
    );
};

// Export the main HUD component
export default FantasyCharacterHUD;
