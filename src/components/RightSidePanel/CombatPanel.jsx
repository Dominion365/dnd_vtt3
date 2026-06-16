import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useDragScroll } from '../../hooks/useDragScroll';
import { formatMonsterHp, getHealthColor, canSeeExactMonsterHp } from '../../utils/healthDisplay';
import './CombatPanel.css';

// Long press duration in milliseconds
const LONG_PRESS_DURATION = 500;

const CombatPanel = ({
  combatants = [],
  currentTurn = 0,
  round = 0,
  isActive = false,
  onStartCombat,
  onEndCombat,
  onNextTurn,
  onAddCombatant,
  onRemoveCombatant,
  onUpdateHP,
  onUpdateInitiative,
  onPinToken,
  onOpenSheet,
  onAddCondition,
  onRemoveCondition,
  onReorder,
  tokensOnMap = [],
  state,
  turnState // Turn state for action economy tracking
}) => {
  const [selectedCombatant, setSelectedCombatant] = useState(null);
  const [editingState, setEditingState] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [showTokenSelector, setShowTokenSelector] = useState(false);
  const [pressedCombatantId, setPressedCombatantId] = useState(null);
  const longPressTimerRef = useRef(null);
  const initiativeTrackerRef = useRef(null);
  const tokenSelectorRef = useRef(null);
  const inputRef = useRef(null);

  const sortedCombatants = [...combatants].sort((a, b) => b.initiative - a.initiative);

  // Initialize drag-to-scroll for initiative tracker
  const initiativeScroll = useDragScroll({
    containerRef: initiativeTrackerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true
  });

  // Start editing HP with inline editor
  const handleStartEditHP = (combatant, e) => {
    e.stopPropagation();
    const hp = combatant.hp ?? 0;
    setEditingState({
      id: combatant.id,
      type: 'hp',
      value: hp,
      originalValue: hp,
      maxHp: combatant.maxHp
    });
  };

  // Start editing Initiative with inline editor
  const handleStartEditInitiative = (combatant, e) => {
    e.stopPropagation();
    const init = combatant.initiative ?? 0;
    setEditingState({
      id: combatant.id,
      type: 'initiative',
      value: init,
      originalValue: init
    });
  };

  // Increment/decrement the editing value
  const handleAdjustValue = (amount) => {
    if (!editingState) return;

    let currentVal = editingState.value === '' ? 0 : editingState.value;
    let newValue = currentVal + amount;

    // Clamp HP between 0 and maxHp
    if (editingState.type === 'hp') {
      newValue = Math.max(0, Math.min(newValue, editingState.maxHp || 999));
    }

    setEditingState({
      ...editingState,
      value: newValue
    });
  };

  // Handle direct input change
  const handleInputChange = (e) => {
    if (!editingState) return;

    const inputValue = e.target.value;

    // Allow empty string for typing
    if (inputValue === '') {
      setEditingState({
        ...editingState,
        value: ''
      });
      return;
    }

    const numValue = parseInt(inputValue, 10);
    if (isNaN(numValue)) return;

    let newValue = numValue;

    // Clamp HP between 0 and maxHp
    if (editingState.type === 'hp') {
      newValue = Math.max(0, Math.min(newValue, editingState.maxHp || 999));
    }

    setEditingState({
      ...editingState,
      value: newValue
    });
  };

  // Handle keyboard input for editing
  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleConfirmEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleAdjustValue(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleAdjustValue(-1);
    }
  };

  // Focus input when editing starts
  useEffect(() => {
    if (editingState && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingState]);

  // Confirm the edit
  const handleConfirmEdit = () => {
    if (!editingState) return;

    // Handle empty value - default to 0
    const finalValue = editingState.value === '' ? 0 : editingState.value;

    if (editingState.type === 'hp') {
      onUpdateHP?.(editingState.id, finalValue);
    } else if (editingState.type === 'initiative') {
      onUpdateInitiative?.(editingState.id, finalValue);
    }

    setEditingState(null);
  };

  // Cancel the edit
  const handleCancelEdit = () => {
    setEditingState(null);
  };

  const handlePinToken = (e, combatant) => {
    e.stopPropagation();
    onPinToken?.(combatant.id);
  };

  // Handle long press start - for opening character/monster sheets OR removing combatant
  const handleCombatantPressStart = useCallback((combatant, e) => {
    e.stopPropagation();
    setPressedCombatantId(combatant.id);

    // Start long press timer - long press shows context menu with remove option
    longPressTimerRef.current = setTimeout(() => {
      // Long press detected - show context menu
      console.log('[CombatPanel] Long press on:', combatant.name);
      setContextMenu({
        x: e.clientX || e.touches?.[0]?.clientX || 100,
        y: e.clientY || e.touches?.[0]?.clientY || 100,
        combatant
      });

      // Clear state
      longPressTimerRef.current = null;
      setPressedCombatantId(null);
    }, LONG_PRESS_DURATION);
  }, []);

  // Handle portrait long press - for opening sheets
  const handlePortraitPressStart = useCallback((combatant, e) => {
    e.stopPropagation();
    setPressedCombatantId(combatant.id);

    // Start long press timer
    longPressTimerRef.current = setTimeout(() => {
      // Long press detected - open sheet
      console.log('[CombatPanel] Long press on portrait:', combatant.name);
      onOpenSheet?.(combatant);

      // Clear state
      longPressTimerRef.current = null;
      setPressedCombatantId(null);
    }, LONG_PRESS_DURATION);
  }, [onOpenSheet]);

  // Handle press end - cancel long press if released early  
  const handlePortraitPressEnd = useCallback((combatant, e) => {
    e.stopPropagation();

    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;

      // Released before long press - treat as click (focus on token)
      if (pressedCombatantId === combatant.id) {
        onPinToken?.(combatant.id);
      }
    }

    setPressedCombatantId(null);
  }, [pressedCombatantId, onPinToken]);

  // Handle press cancel
  const handlePortraitPressCancel = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressedCombatantId(null);
  }, []);

  // Cleanup long press timer on unmount
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const handleQuickHP = (combatant, amount, e) => {
    e.stopPropagation();
    const newHP = Math.max(0, Math.min(combatant.hp + amount, combatant.maxHp));
    onUpdateHP?.(combatant.id, newHP);
  };

  const handleContextMenu = (e, combatant) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      combatant
    });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const getHPPercentage = (hp, maxHp) => {
    return (hp / maxHp) * 100;
  };

  const getHPBarColor = (percentage) => {
    if (percentage > 50) return 'var(--hp-healthy)';
    if (percentage > 25) return 'var(--hp-wounded)';
    return 'var(--hp-critical)';
  };

  const getCombatantTypeClass = (type) => {
    switch (type) {
      case 'player': return 'combatant-player';
      case 'enemy': return 'combatant-enemy';
      case 'npc': return 'combatant-npc';
      default: return '';
    }
  };

  React.useEffect(() => {
    const handleClick = () => closeContextMenu();
    if (contextMenu) {
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [contextMenu]);

  // Close token selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tokenSelectorRef.current && !tokenSelectorRef.current.contains(e.target)) {
        setShowTokenSelector(false);
      }
    };
    if (showTokenSelector) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showTokenSelector]);

  // Get tokens that are not already in combat
  const getAvailableTokens = () => {
    const combatantIds = new Set(combatants.map(c => c.id));
    return tokensOnMap.filter(token => !combatantIds.has(token.id));
  };

  // Group tokens by type
  const groupTokensByType = (tokens) => {
    const groups = {
      players: [],
      npcs: [],
      enemies: []
    };

    tokens.forEach(token => {
      if (token.isPlayer || token.type === 'PC' || token.type === 'player') {
        groups.players.push(token);
      } else if (token.isNPC || token.type === 'npc' || token.type === 'NPC') {
        groups.npcs.push(token);
      } else {
        groups.enemies.push(token);
      }
    });

    return groups;
  };

  // Handle adding a single token to combat
  const handleAddToken = (token) => {
    const initiativeRoll = Math.floor(Math.random() * 20) + 1;
    const dexMod = token.stats?.dexterity?.modifier ??
      token.abilityScores?.dexterity?.modifier ??
      (token.abilityScores?.dexterity?.score ? Math.floor((token.abilityScores.dexterity.score - 10) / 2) : 0) ??
      (token.dex ? Math.floor((token.dex - 10) / 2) : 0) ??
      0;
    const initiative = initiativeRoll + dexMod;

    let currentHp;
    if (typeof token.hp === 'number') {
      currentHp = token.hp;
    } else if (token.hp?.current !== undefined) {
      currentHp = token.hp.current;
    } else if (token.hp?.average !== undefined) {
      currentHp = token.hp.average;
    } else if (token.hitPoints?.current !== undefined) {
      currentHp = token.hitPoints.current;
    } else if (token.currentHp !== undefined) {
      currentHp = token.currentHp;
    } else {
      currentHp = 10;
    }

    let maxHp;
    if (typeof token.maxHp === 'number') {
      maxHp = token.maxHp;
    } else if (token.hitPoints?.max !== undefined) {
      maxHp = token.hitPoints.max;
    } else if (token.hpMax !== undefined) {
      maxHp = token.hpMax;
    } else if (token.hp?.max !== undefined) {
      maxHp = token.hp.max;
    } else if (token.hp?.average !== undefined) {
      maxHp = token.hp.average;
    } else {
      maxHp = currentHp;
    }

    let combatantType = 'enemy';
    if (token.isPlayer || token.type === 'PC' || token.type === 'player') {
      combatantType = 'player';
    } else if (token.type === 'npc' || token.isNPC) {
      combatantType = 'npc';
    }

    const portrait = token.portraitPath ?? token.portrait ?? token.token ?? token.img ?? null;

    let combatantName;
    if (typeof token.name === 'object' && token.name !== null) {
      combatantName = token.name.name || token.name.role || 'Unknown';
    } else {
      combatantName = token.name || token.role || 'Unknown';
    }

    const newCombatant = {
      id: token.id,
      name: combatantName,
      type: combatantType,
      hp: currentHp,
      maxHp: maxHp,
      initiative: initiative,
      conditions: token.conditions || [],
      portrait: portrait
    };

    onAddCombatant?.(newCombatant);
  };

  const handleAddAllTokens = () => {
    const availableTokens = getAvailableTokens();
    availableTokens.forEach(token => handleAddToken(token));
    setShowTokenSelector(false);
  };

  const handleAddButtonClick = () => {
    setShowTokenSelector(!showTokenSelector);
  };

  const availableTokens = getAvailableTokens();
  const groupedTokens = groupTokensByType(availableTokens);
  const hasAvailableTokens = availableTokens.length > 0;

  // Calculate action economy values
  const movementRemaining = turnState ? Math.max(0, (turnState.movementMax || 30) - (turnState.movementUsed || 0)) : 30;

  // Get user role from state
  // In single-player mode (no network connection), role is null - which means full GM privileges
  const userRole = state?.networkState?.role;
  const showExactHpToPlayers = state?.settings?.showExactHpToPlayers || false;

  return (
    <div className="combat-panel">
      {/* Combat Controls */}
      <div className="combat-controls">
        <div className="combat-status">
          <div className="combat-state">
            <span className={`state-indicator ${isActive ? 'active' : 'inactive'}`}>
              {isActive ? '⚔️ Active' : '⏸️ Inactive'}
            </span>
            {isActive && <span className="round-number">Round {round}</span>}
          </div>
        </div>

        <div className="combat-actions">
          {!isActive ? (
            <button className="btn-start-combat touch-btn" onClick={onStartCombat}>
              Start Combat
            </button>
          ) : (
            <>
              <button className="btn-next-turn touch-btn" onClick={onNextTurn}>
                Next Turn
              </button>
              <button className="btn-end-combat touch-btn" onClick={onEndCombat}>
                End Combat
              </button>
            </>
          )}
          <button className="btn-add-combatant touch-btn" onClick={handleAddButtonClick}>
            ➕ Add
          </button>
        </div>

        {/* Token Selector Popup */}
        {showTokenSelector && (
          <div className="token-selector-popup" ref={tokenSelectorRef}>
            <div className="token-selector-header">
              <span>Add to Combat</span>
              <button
                className="token-selector-close touch-btn-small"
                onClick={() => setShowTokenSelector(false)}
              >
                ✕
              </button>
            </div>

            {!hasAvailableTokens ? (
              <div className="token-selector-empty">
                <span className="empty-icon">🗺️</span>
                <span className="empty-text">No tokens on the battlefield</span>
                <span className="empty-hint">Add tokens to the map first</span>
              </div>
            ) : (
              <>
                <div className="token-selector-actions">
                  <button
                    className="btn-add-all touch-btn"
                    onClick={handleAddAllTokens}
                    disabled={!hasAvailableTokens}
                  >
                    ➕ Add All ({availableTokens.length})
                  </button>
                </div>

                <div className="token-selector-list">
                  {groupedTokens.players.length > 0 && (
                    <div className="token-group">
                      <div className="token-group-header player-header">
                        <span className="group-icon">👤</span>
                        <span>Players ({groupedTokens.players.length})</span>
                      </div>
                      {groupedTokens.players.map(token => (
                        <div
                          key={token.id}
                          className="token-selector-item token-player"
                          onClick={() => handleAddToken(token)}
                        >
                          <div className="token-selector-portrait">
                            {(token.portraitPath || token.portrait || token.token) ? (
                              <img src={token.portraitPath || token.portrait || token.token} alt={token.name} />
                            ) : (
                              <div className="token-portrait-placeholder">
                                {token.name ? token.name.charAt(0).toUpperCase() : '?'}
                              </div>
                            )}
                          </div>
                          <span className="token-selector-name">{token.name || 'Unknown'}</span>
                          <span className="token-selector-add">+</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {groupedTokens.npcs.length > 0 && (
                    <div className="token-group">
                      <div className="token-group-header npc-header">
                        <span className="group-icon">🎭</span>
                        <span>NPCs ({groupedTokens.npcs.length})</span>
                      </div>
                      {groupedTokens.npcs.map(token => (
                        <div
                          key={token.id}
                          className="token-selector-item token-npc"
                          onClick={() => handleAddToken(token)}
                        >
                          <div className="token-selector-portrait">
                            {(token.portraitPath || token.portrait || token.token) ? (
                              <img src={token.portraitPath || token.portrait || token.token} alt={token.name} />
                            ) : (
                              <div className="token-portrait-placeholder npc">
                                {token.name ? token.name.charAt(0).toUpperCase() : '?'}
                              </div>
                            )}
                          </div>
                          <span className="token-selector-name">{token.name || 'Unknown'}</span>
                          <span className="token-selector-add">+</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {groupedTokens.enemies.length > 0 && (
                    <div className="token-group">
                      <div className="token-group-header enemy-header">
                        <span className="group-icon">👹</span>
                        <span>Enemies ({groupedTokens.enemies.length})</span>
                      </div>
                      {groupedTokens.enemies.map(token => (
                        <div
                          key={token.id}
                          className="token-selector-item token-enemy"
                          onClick={() => handleAddToken(token)}
                        >
                          <div className="token-selector-portrait">
                            {(token.portraitPath || token.portrait || token.token) ? (
                              <img src={token.portraitPath || token.portrait || token.token} alt={token.name} />
                            ) : (
                              <div className="token-portrait-placeholder enemy">
                                {token.name ? token.name.charAt(0).toUpperCase() : '?'}
                              </div>
                            )}
                          </div>
                          <span className="token-selector-name">{token.name || 'Unknown'}</span>
                          <span className="token-selector-add">+</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Action Economy Display - Shows current combatant's action status */}
        {isActive && (
          <div className="action-economy">
            <div
              className={`economy-item ${turnState?.actionUsed ? 'used' : 'available'}`}
              title={turnState?.actionUsed ? "Action used" : "Action available"}
            >
              <span className="economy-icon">🗡️</span>
              <span className="economy-label">Action</span>
              {turnState?.actionUsed && <span className="economy-check">✓</span>}
            </div>
            <div
              className={`economy-item ${turnState?.bonusActionUsed ? 'used' : 'available'}`}
              title={turnState?.bonusActionUsed ? "Bonus action used" : "Bonus action available"}
            >
              <span className="economy-icon">⚡</span>
              <span className="economy-label">Bonus</span>
              {turnState?.bonusActionUsed && <span className="economy-check">✓</span>}
            </div>
            <div
              className={`economy-item ${turnState?.reactionUsed ? 'used' : 'available'}`}
              title={turnState?.reactionUsed ? "Reaction used" : "Reaction available"}
            >
              <span className="economy-icon">🛡️</span>
              <span className="economy-label">Reaction</span>
              {turnState?.reactionUsed && <span className="economy-check">✓</span>}
            </div>
            <div
              className={`economy-item movement ${movementRemaining <= 0 ? 'used' : 'available'}`}
              title={`Movement: ${movementRemaining}/${turnState?.movementMax || 30} ft`}
            >
              <span className="economy-icon">👣</span>
              <span className="economy-label">{movementRemaining}ft</span>
            </div>
          </div>
        )}
      </div>

      {/* Combatants List */}
      <div className="combatants-list">
        {sortedCombatants.map((combatant, index) => {
          const isCurrentTurn = isActive && index === currentTurn;
          const hpPercentage = getHPPercentage(combatant.hp, combatant.maxHp);
          const isDead = combatant.hp <= 0;
          const isEditing = editingState?.id === combatant.id;
          const isEditingHP = isEditing && editingState.type === 'hp';
          const isEditingInitiative = isEditing && editingState.type === 'initiative';

          return (
            <div
              key={combatant.id}
              className={`combatant-row ${getCombatantTypeClass(combatant.type)} ${isCurrentTurn ? 'current-turn' : ''} ${isDead ? 'dead' : ''} ${selectedCombatant === combatant.id ? 'selected' : ''} ${isEditing ? 'editing' : ''}`}
              onClick={() => setSelectedCombatant(combatant.id)}
              onContextMenu={(e) => handleContextMenu(e, combatant)}
            >
              {/* Portrait - Click to focus, long-press to open sheet */}
              <div
                className={`combatant-portrait ${pressedCombatantId === combatant.id ? 'pressed' : ''}`}
                onMouseDown={(e) => handlePortraitPressStart(combatant, e)}
                onMouseUp={(e) => handlePortraitPressEnd(combatant, e)}
                onMouseLeave={handlePortraitPressCancel}
                onTouchStart={(e) => handlePortraitPressStart(combatant, e)}
                onTouchEnd={(e) => handlePortraitPressEnd(combatant, e)}
                onTouchCancel={handlePortraitPressCancel}
                title="Click to focus • Long-press for sheet"
              >
                {(combatant.tokenPath || combatant.portraitPath || combatant.portrait || combatant.image) ? (
                  <img
                    src={combatant.tokenPath || combatant.portraitPath || combatant.portrait || combatant.image}
                    alt={combatant.name || 'Combatant'}
                    onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                  />
                ) : (
                  <div className="portrait-placeholder">
                    {combatant.name ? combatant.name.charAt(0).toUpperCase() : '?'}
                  </div>
                )}
                <div className="portrait-placeholder" style={{ display: 'none' }}>
                  {combatant.name ? combatant.name.charAt(0).toUpperCase() : '?'}
                </div>
              </div>

              {/* Main Info Column */}
              <div className="combatant-main">
                <span className="combatant-name">
                  {(typeof combatant.name === 'object') ? (combatant.name.name || combatant.name.role || 'Unknown') : combatant.name}
                </span>

                {/* HP Row - Role-based display */}
                <div className="combatant-hp-row">
                  {combatant.type === 'player' ? (
                    // Players always show exact HP
                    !isEditingHP ? (
                      <div
                        className={`hp-badge touch-target ${hpPercentage > 50 ? 'healthy' : hpPercentage > 25 ? 'wounded' : 'critical'}`}
                        onClick={(e) => handleStartEditHP(combatant, e)}
                        title="Click to edit HP"
                      >
                        <span className="hp-current">{combatant.hp}</span>
                        <span className="hp-separator">/</span>
                        <span className="hp-max">{combatant.maxHp}</span>
                      </div>
                    ) : (
                      <div className="inline-value-editor hp-editor" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="inline-btn decrement"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleAdjustValue(-1)}
                          title="Decrease HP"
                        >▼</button>
                        <input
                          ref={inputRef}
                          type="number"
                          className="inline-input"
                          value={editingState.value}
                          onChange={handleInputChange}
                          onKeyDown={handleInputKeyDown}
                          min={0}
                          max={editingState.maxHp || 999}
                        />
                        <button
                          className="inline-btn increment"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleAdjustValue(1)}
                          title="Increase HP"
                        >▲</button>
                        {editingState.value !== editingState.originalValue && (
                          <span className={`change-delta ${(editingState.value - editingState.originalValue) >= 0 ? 'positive' : 'negative'}`}>
                            {(editingState.value - editingState.originalValue) >= 0 ? '+' : ''}{editingState.value - editingState.originalValue}
                          </span>
                        )}
                        <button
                          className="inline-btn confirm"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleConfirmEdit}
                          title="Confirm change"
                        >✓</button>
                        <button
                          className="inline-btn cancel"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleCancelEdit}
                          title="Cancel"
                        >✕</button>
                      </div>
                    )
                  ) : (
                    // Monsters/NPCs show based on role (null = single-player = GM privileges)
                    !isEditingHP ? (
                      <div
                        className={`hp-badge touch-target ${canSeeExactMonsterHp(userRole, showExactHpToPlayers) ? 'gamemaster' : 'player'}`}
                        onClick={canSeeExactMonsterHp(userRole, showExactHpToPlayers) ? ((e) => handleStartEditHP(combatant, e)) : undefined}
                        title={canSeeExactMonsterHp(userRole, showExactHpToPlayers) ? "Click to edit HP" : "HP state (GM only)"}
                        style={{
                          color: getHealthColor(formatMonsterHp(combatant.hp, combatant.maxHp, userRole, showExactHpToPlayers).state),
                          fontWeight: canSeeExactMonsterHp(userRole, showExactHpToPlayers) ? 'bold' : 'normal'
                        }}
                      >
                        {formatMonsterHp(combatant.hp, combatant.maxHp, userRole, showExactHpToPlayers).display}
                      </div>
                    ) : (
                      <div className="inline-value-editor hp-editor" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="inline-btn decrement"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleAdjustValue(-1)}
                          title="Decrease HP"
                        >▼</button>
                        <input
                          ref={inputRef}
                          type="number"
                          className="inline-input"
                          value={editingState.value}
                          onChange={handleInputChange}
                          onKeyDown={handleInputKeyDown}
                          min={0}
                          max={editingState.maxHp || 999}
                        />
                        <button
                          className="inline-btn increment"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleAdjustValue(1)}
                          title="Increase HP"
                        >▲</button>
                        {editingState.value !== editingState.originalValue && (
                          <span className={`change-delta ${(editingState.value - editingState.originalValue) >= 0 ? 'positive' : 'negative'}`}>
                            {(editingState.value - editingState.originalValue) >= 0 ? '+' : ''}{editingState.value - editingState.originalValue}
                          </span>
                        )}
                        <button
                          className="inline-btn confirm"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleConfirmEdit}
                          title="Confirm change"
                        >✓</button>
                        <button
                          className="inline-btn cancel"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleCancelEdit}
                          title="Cancel"
                        >✕</button>
                      </div>
                    )
                  )}
                </div>

                {/* Conditions */}
                {combatant.conditions && combatant.conditions.length > 0 && (
                  <div className="conditions">
                    {combatant.conditions.map((cond, i) => {
                      let safeCondition = cond;
                      if (typeof cond === 'object' && cond !== null) {
                        safeCondition = cond.condition || cond.name || 'Unknown';
                      }
                      const conditionString = String(safeCondition);
                      return (
                        <span
                          key={`${combatant.id}-${conditionString}-${i}`}
                          className="condition-icon"
                          title={conditionString}
                        >
                          {getConditionIcon(conditionString)}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Initiative - Right side, inline editable */}
              {!isEditingInitiative ? (
                <div
                  className="combatant-initiative touch-target"
                  title="Click to edit initiative"
                  onClick={(e) => handleStartEditInitiative(combatant, e)}
                >
                  {combatant.initiative}
                </div>
              ) : (
                <div className="inline-value-editor initiative-editor" onClick={(e) => e.stopPropagation()}>
                  <button
                    className="inline-btn round decrement"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); handleAdjustValue(-1); }}
                    title="Decrease initiative"
                  >◀</button>
                  <input
                    ref={inputRef}
                    type="number"
                    className="inline-input initiative-input"
                    value={editingState.value}
                    onChange={handleInputChange}
                    onKeyDown={handleInputKeyDown}
                  />
                  <button
                    className="inline-btn round increment"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); handleAdjustValue(1); }}
                    title="Increase initiative"
                  >▶</button>
                  {editingState.value !== editingState.originalValue && (
                    <span className={`change-delta ${(editingState.value - editingState.originalValue) >= 0 ? 'positive' : 'negative'}`}>
                      {(editingState.value - editingState.originalValue) >= 0 ? '+' : ''}{editingState.value - editingState.originalValue}
                    </span>
                  )}
                  <button
                    className="inline-btn confirm"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); handleConfirmEdit(); }}
                    title="Confirm change"
                  >✓</button>
                  <button
                    className="inline-btn cancel"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); handleCancelEdit(); }}
                    title="Cancel"
                  >✕</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Context Menu - Now includes Remove option */}
      {contextMenu && (
        <div
          className="combatant-context-menu"
          style={{
            position: 'fixed',
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`
          }}
        >
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, -5, { stopPropagation: () => { } });
            closeContextMenu();
          }}>
            Damage 5
          </button>
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, -10, { stopPropagation: () => { } });
            closeContextMenu();
          }}>
            Damage 10
          </button>
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, 5, { stopPropagation: () => { } });
            closeContextMenu();
          }}>
            Heal 5
          </button>
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, 10, { stopPropagation: () => { } });
            closeContextMenu();
          }}>
            Heal 10
          </button>
          <div className="menu-separator" />
          <button onClick={() => {
            onAddCondition?.(contextMenu.combatant.id);
            closeContextMenu();
          }}>
            Add Condition
          </button>
          <button onClick={() => {
            onRemoveCondition?.(contextMenu.combatant.id);
            closeContextMenu();
          }}>
            Remove Condition
          </button>
          <div className="menu-separator" />
          <button onClick={() => {
            onOpenSheet?.(contextMenu.combatant);
            closeContextMenu();
          }}>
            Open Character Sheet
          </button>
          <div className="menu-separator" />
          <button
            className="menu-danger"
            onClick={() => {
              onRemoveCombatant?.(contextMenu.combatant.id);
              closeContextMenu();
            }}
          >
            Remove from Combat
          </button>
        </div>
      )}
    </div>
  );
};

function getConditionIcon(condition) {
  const icons = {
    blinded: '🙈',
    charmed: '💖',
    deafened: '🙉',
    frightened: '😱',
    grappled: '🤝',
    incapacitated: '😵',
    invisible: '👻',
    paralyzed: '⚡',
    petrified: '🗿',
    poisoned: '☠️',
    prone: '⬇️',
    restrained: '⛓️',
    stunned: '💫',
    unconscious: '😴',
    exhaustion: '😓',
    concentrating: '🧠'
  };
  return icons[condition.toLowerCase()] || '❓';
}

export default CombatPanel;
