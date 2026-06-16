import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import BestiaryPanel from './BestiaryPanel';
import CompendiumPanel from './CompendiumPanel';
import LogsPanel from './LogsPanel';
import CombatPanel from './CombatPanel';
import CharacterPanel from './CharacterPanel';
import ScenesPanel from './ScenesPanel';
import { getMonsterImageWithFallback } from '../../utils/monsterImageLoader';
import { createEntityInstance, parse5eToolsMonster } from '../../utils/monsterDataParser';
import './RightSidePanel.css';

const RightSidePanel = () => {
  const {
    state,
    toggleRightPanel,
    addMessage,
    addDiceRoll,
    addChatMessage,
    addDiceRollLog,
    clearChatLogs,
    clearDiceLogs,
    startCombatPanel,
    endCombatPanel,
    startCombat, // Destructure the real startCombat action
    nextTurnPanel,
    advanceTurn,
    endCombat,
    addCombatant,
    removeCombatant,
    updateCombatantHP,
    addEnemy,
    updatePan,
    updateZoom,
    dispatch
  } = useGame();

  const { rightPanel } = state;
  const [activeTab, setActiveTab] = useState('logs');
  const [bestiaryKey, setBestiaryKey] = useState(0);
  const prevGauntletModeRef = useRef(state.gauntletModeActive);

  // Refs for long-press on toggle button
  const longPressTimer = useRef(null);
  const touchStartPos = useRef({ x: 0, y: 0 });
  const wasLongPressRef = useRef(false);

  // Force BestiaryPanel remount when it becomes active
  useEffect(() => {
    if (activeTab === 'bestiary') {
      setBestiaryKey(prev => prev + 1);
    }
  }, [activeTab]);

  const tabs = [
    { id: 'logs', icon: '📜', ariaLabel: 'Logs' },
    { id: 'combat', icon: '⚔️', ariaLabel: 'Combat' },
    { id: 'characters', icon: '👥', ariaLabel: 'Characters' },
    { id: 'bestiary', icon: '🐲', ariaLabel: 'Bestiary' },
    { id: 'compendium', icon: '📚', ariaLabel: 'Compendium' }
  ];

  const isGamemaster = state.networkState?.role === 'gamemaster' || !state.networkState?.connected;
  if (isGamemaster) {
    tabs.push({ id: 'scenes', icon: '🖼️', ariaLabel: 'Scenes' });
  }

  const handleToggleClick = (e) => {
    // If we're currently simulating a right-click or long-press, ignore the standard click event entirely
    if (wasLongPressRef.current) {
      wasLongPressRef.current = false;
      return;
    }
    toggleRightPanel();
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.button !== 2 && e.pointerType === 'mouse') return; // React to left or right click, or touch

    const pointerX = e.clientX || (e.touches && e.touches[0].clientX);
    const pointerY = e.clientY || (e.touches && e.touches[0].clientY);
    touchStartPos.current = { x: pointerX, y: pointerY };

    longPressTimer.current = setTimeout(() => {
      wasLongPressRef.current = true;
      // Open the Game Menu (M key equivalent)
      dispatch({ type: 'TOGGLE_MENU', payload: { isOpen: true } });
    }, 500);
  };

  const handlePointerMove = (e) => {
    if (!longPressTimer.current) return;

    const pointerX = e.clientX || (e.touches && e.touches[0].clientX);
    const pointerY = e.clientY || (e.touches && e.touches[0].clientY);
    if (!pointerX || !pointerY) return;

    const dx = Math.abs(pointerX - touchStartPos.current.x);
    const dy = Math.abs(pointerY - touchStartPos.current.y);

    if (dx > 10 || dy > 10) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handlePointerUpOrCancel = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handlePointerContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Open the Game Menu on right click instantly
    dispatch({ type: 'TOGGLE_MENU', payload: { isOpen: true } });
  };

  const handleAddMonsterToMap = (monster) => {
    // Extract AC value safely from different formats
    const extractAC = (ac) => {
      if (Array.isArray(ac)) {
        const acEntry = ac[0];
        if (typeof acEntry === 'object' && acEntry !== null && 'ac' in acEntry) {
          return acEntry.ac;
        }
        return acEntry || 10;
      }
      return ac || 10;
    };

    // Calculate the center of the current view based on pan and zoom
    // Use the same logic as in GameBoard.jsx to determine the effective grid offsets
    let effectiveOffsetX = state.gridOffsetX;
    let effectiveOffsetY = state.gridOffsetY;

    const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
    if (isFreeGrid) {
      // Calculate effective grid offsets for free grid mode
      const canvasWidth = window.innerWidth;
      const canvasHeight = window.innerHeight;
      const mapWidth = state.mapDimensions.width;
      const mapHeight = state.mapDimensions.height;
      const scaleX = canvasWidth / mapWidth;
      const scaleY = canvasHeight / mapHeight;
      const scale = Math.min(scaleX, scaleY);

      const scaledMapWidth = mapWidth * scale;
      const scaledMapHeight = mapHeight * scale;
      effectiveOffsetX = (canvasWidth - scaledMapWidth) / 2;
      effectiveOffsetY = (canvasHeight - scaledMapHeight) / 2;
    }

    const centerX = -state.panOffsetX / state.zoomScale + window.innerWidth / 2 / state.zoomScale;
    const centerY = -state.panOffsetY / state.zoomScale + window.innerHeight / 2 / state.zoomScale;

    // Convert to grid coordinates using the effective offsets
    let gridCenterX, gridCenterY;
    if (isFreeGrid) {
      gridCenterX = Math.floor((centerX - effectiveOffsetX) / state.gridSize);
      gridCenterY = Math.floor((centerY - effectiveOffsetY) / state.gridSize);
    } else {
      gridCenterX = Math.floor((centerX - state.gridOffsetX) / state.gridSize);
      gridCenterY = Math.floor((centerY - state.gridOffsetY) / state.gridSize);
    }

    // Find a valid position for the monster (not overlapping with existing tokens and not on walls)
    let validPosition = null;
    let searchRadius = 0;
    const maxSearchRadius = 10; // Limit the search radius to avoid infinite loops

    // Get all current entity positions to avoid placing on top of them
    const entityPositions = new Set();
    state.characters.forEach(char => {
      entityPositions.add(`${char.gridX},${char.gridY}`);
    });
    state.enemies.forEach(enemy => {
      entityPositions.add(`${enemy.gridX},${enemy.gridY}`);
    });

    // Search for a valid position in expanding rings around the center
    while (!validPosition && searchRadius <= maxSearchRadius) {
      // Check the current ring
      for (let dx = -searchRadius; dx <= searchRadius; dx++) {
        for (let dy = -searchRadius; dy <= searchRadius; dy++) {
          // Only check positions on the perimeter of the square (ring)
          if (Math.abs(dx) === searchRadius || Math.abs(dy) === searchRadius) {
            const testX = gridCenterX + dx;
            const testY = gridCenterY + dy;

            // Check if position is within map bounds
            const maxGridX = state.mapDimensions.width - 1;
            const maxGridY = state.mapDimensions.height - 1;
            if (testX >= 0 && testX <= maxGridX &&
              testY >= 0 && testY <= maxGridY) {

              // Check if position is not occupied by another entity
              if (!entityPositions.has(`${testX},${testY}`)) {
                // We're not checking walls here since the game handles pathfinding when needed
                validPosition = { gridX: testX, gridY: testY };
                break;
              }
            }
          }
        }
        if (validPosition) break;
      }
      searchRadius++;
    }

    // If no valid position found near center, use the center position and accept overlap
    if (!validPosition) {
      validPosition = { gridX: gridCenterX, gridY: gridCenterY };
    }

    // Parse the monster data into a standard template
    const template = parse5eToolsMonster(monster);

    // Define overrides including position
    const overrides = {
      id: `${monster.name.replace(/\s+/g, '_')}-${Date.now()}`,
      customName: monster.name,
      position: { x: validPosition.gridX, y: validPosition.gridY }, // Note: createEntityInstance might use x/y or gridX/gridY depending on implementation, let's stick to what the function expects or map it below
      currentHP: monster.hp?.average || 10,
      maxHP: monster.hp?.average || 10,
    };

    // Create the entity instance (this adds the AI profile)
    const instance = createEntityInstance(template.id, template, overrides);

    // Map instance to the enemy format expected by GameContext/Reducer
    // The reducer expects: id, name, gridX, gridY, hp, maxHp, ac, speed, portraitPath, etc.
    // And crucially, the AI system needs: aiProfile
    const newEnemy = {
      id: instance.id,
      name: instance.customName || template.name,
      gridX: validPosition.gridX,
      gridY: validPosition.gridY,
      maxHp: instance.maxHP,
      hp: instance.currentHP,
      ac: extractAC(template.ac),
      speed: template.speed?.walk || 30,
      portraitPath: getMonsterImageWithFallback(monster),
      framePath: null,
      themeColor: '#FF0000',
      isPlayer: false,
      source: template.source,
      size: Array.isArray(template.size)
        ? (typeof template.size[0] === 'string' ? template.size[0] : 'M')
        : (typeof template.size === 'string' ? template.size : 'M'),

      // AI Integration
      aiProfile: instance.aiProfile,

      // Store full data for reference
      template: template,
      instance: instance
    };

    // Add the enemy to the game state
    addEnemy(newEnemy);
  };

  const handleSendMessage = (message) => {
    addChatMessage({
      id: Date.now(),
      sender: 'user',
      content: message,
      timestamp: new Date().toISOString(),
      type: 'player'
    });
  };

  const handleRollDice = (roll) => {
    addDiceRollLog({
      id: Date.now(),
      user: roll.user || 'System',
      character: roll.character || null,
      purpose: roll.purpose || 'Manual Roll',
      dieType: roll.dieType || roll.notation,
      modifier: roll.modifier || 0,
      result: roll.result,
      total: roll.total || roll.result,
      timestamp: new Date().toISOString()
    });
  };

  // Auto-close the panel when gauntlet mode becomes active
  useEffect(() => {
    // When gauntlet mode becomes active, close the panel
    if (state.gauntletModeActive && !prevGauntletModeRef.current && rightPanel.isOpen) {
      toggleRightPanel();
    }
    prevGauntletModeRef.current = state.gauntletModeActive;
  }, [state.gauntletModeActive, rightPanel.isOpen, toggleRightPanel]);

  useEffect(() => {
    // State change effect for right panel
  }, [rightPanel.isOpen]);

  // In gauntlet mode, completely hide the toggle button and panel when closed
  // This provides a cleaner look for the arcade-style gauntlet experience
  const shouldHideCompletely = state.gauntletModeActive && !rightPanel.isOpen;

  return (
    <>
      {/* Toggle button - hidden completely in gauntlet mode when panel is closed */}
      <button
        className={`right-panel-toggle ${state.gauntletModeActive ? 'gauntlet-mode' : ''} ${shouldHideCompletely ? 'hidden-gauntlet' : ''}`}
        onClick={handleToggleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onPointerLeave={handlePointerUpOrCancel}
        onContextMenu={handlePointerContextMenu}
        aria-label={rightPanel.isOpen ? 'Close panel' : 'Open panel'}
        title={state.gauntletModeActive ? 'Toggle Panel (P)' : 'Click to Toggle, Long-Press for GM Menu'}
      >
        <span className="toggle-icon">{rightPanel.isOpen ? '›' : '‹'}</span>
      </button>

      {/* Main panel - always fills full screen height regardless of UI scale */}
      <div
        className={`right-side-panel ${rightPanel.isOpen ? 'open' : ''} ${state.gauntletModeActive ? 'gauntlet-mode' : ''}`}
        style={{
          // Separate translate (for open/close) from scale
          // Scale the panel but compensate height to always fill screen
          transform: `translateX(${rightPanel.isOpen ? '0' : '100%'}) scale(${state.settings.uiScale || 1})`,
          transformOrigin: 'top right',
          // Compensate height for scale so panel always fills viewport
          // With scale 0.9, height needs to be 100vh/0.9 = 111.11vh to appear as 100vh
          height: `calc(100vh / ${state.settings.uiScale || 1})`
        }}
      >
        {/* Tab bar */}
        <div className="panel-tab-bar">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`panel-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              aria-label={tab.ariaLabel}
              title={tab.ariaLabel}
            >
              <span className="tab-icon">{tab.icon}</span>
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="panel-tab-content">
          {activeTab === 'logs' && (
            <LogsPanel
              messages={rightPanel.chatLogs}
              diceRolls={rightPanel.diceRolls}
              onSendMessage={handleSendMessage}
              onRollDice={handleRollDice}
              onClearChat={clearChatLogs}
              onClearDice={clearDiceLogs}
            />
          )}
          {activeTab === 'combat' && (
            <CombatPanel
              combatants={rightPanel.combatants}
              currentTurn={rightPanel.currentTurn}
              round={rightPanel.round}
              isActive={rightPanel.combatActive}
              onStartCombat={startCombat} // Use the real action that rolls initiative
              onEndCombat={endCombat}
              onNextTurn={advanceTurn}
              onAddCombatant={addCombatant}
              onRemoveCombatant={removeCombatant}
              onUpdateHP={updateCombatantHP}
              onUpdateInitiative={(id, initiative) => {
                dispatch({ type: 'UPDATE_COMBATANT_INITIATIVE', payload: { id, initiative } });
              }}
              onAddCondition={(id) => { }}
              onRemoveCondition={(id) => { }}
              onReorder={(order) => { }}
              tokensOnMap={[...state.characters, ...state.enemies]}
              onPinToken={(id) => {
                // Focus camera on token using PIN_TOKEN action
                dispatch({ type: 'PIN_TOKEN', payload: { id } });
              }}
              onOpenSheet={(combatant) => {
                // Check if it's a player character or monster
                const isPlayer = state.playerCharacters?.has(combatant.id);
                if (isPlayer) {
                  dispatch({
                    type: 'OPEN_PC_SHEET',
                    payload: { characterId: combatant.id, initialTab: 'details' }
                  });
                } else {
                  // Find full enemy data from state.enemies
                  const fullEnemy = state.enemies?.find(e => e.id === combatant.id);

                  if (fullEnemy) {
                    // Use the same approach as BestiaryPanel.handleViewCharacterSheet
                    // Check if enemy already has template data, otherwise create from scratch
                    let template, instance;

                    if (fullEnemy.template) {
                      // Enemy was added from bestiary and has template data
                      template = fullEnemy.template;
                      instance = fullEnemy.instance || createEntityInstance(template.id, template);
                    } else {
                      // Create template from enemy data
                      // Build a monster-like object for parse5eToolsMonster
                      const monsterData = {
                        name: fullEnemy.name,
                        source: fullEnemy.source || 'Unknown',
                        hp: { average: fullEnemy.maxHp || fullEnemy.hp },
                        ac: fullEnemy.ac,
                        speed: { walk: fullEnemy.speed || 30 },
                        str: fullEnemy.abilities?.str || fullEnemy.abilityScores?.str?.score || 10,
                        dex: fullEnemy.abilities?.dex || fullEnemy.abilityScores?.dex?.score || 10,
                        con: fullEnemy.abilities?.con || fullEnemy.abilityScores?.con?.score || 10,
                        int: fullEnemy.abilities?.int || fullEnemy.abilityScores?.int?.score || 10,
                        wis: fullEnemy.abilities?.wis || fullEnemy.abilityScores?.wis?.score || 10,
                        cha: fullEnemy.abilities?.cha || fullEnemy.abilityScores?.cha?.score || 10,
                        action: fullEnemy.action || fullEnemy.actions || [],
                        trait: fullEnemy.trait || fullEnemy.traits || [],
                        type: fullEnemy.type || 'Unknown',
                        size: fullEnemy.size || 'M',
                        cr: fullEnemy.cr
                      };

                      template = parse5eToolsMonster(monsterData);
                      instance = createEntityInstance(template.id, template);
                    }

                    // Add template and instance to state
                    dispatch({ type: 'ADD_ENTITY_TEMPLATE', payload: { id: template.id, template } });
                    dispatch({ type: 'ADD_ENTITY_INSTANCE', payload: { id: instance.id, instance } });

                    // Open the character sheet with proper instanceId
                    dispatch({
                      type: 'OPEN_CHARACTER_SHEET',
                      payload: {
                        instanceId: instance.id,
                        templateId: template.id,
                        position: { x: 200, y: 100 }
                      }
                    });
                  } else {
                    console.warn('[RightSidePanel] Could not find enemy data for:', combatant.id);
                  }
                }
              }}
              state={state}
              turnState={state.turnState}
            />
          )}
          {activeTab === 'characters' && (
            <CharacterPanel />
          )}
          {activeTab === 'bestiary' && (
            <BestiaryPanel
              key={`bestiary-${bestiaryKey}`}
              onAddToMap={handleAddMonsterToMap}
            />
          )}
          <div style={{ display: activeTab === 'compendium' ? 'block' : 'none', height: '100%' }}>
            <CompendiumPanel />
          </div>
          {activeTab === 'scenes' && isGamemaster && (
            <ScenesPanel />
          )}
        </div>
      </div>
    </>
  );
};

export default RightSidePanel;
