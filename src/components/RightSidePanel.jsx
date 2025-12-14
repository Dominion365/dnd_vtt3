import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext/index';
import BestiaryPanel from './BestiaryPanel';
import LogsPanel from './LogsPanel';
import CombatPanel from './CombatPanel';
import { getMonsterImageWithFallback } from '../../utils/monsterImageLoader';
import './RightSidePanel.css';

const RightSidePanel = () => {
 const {
    state,
    toggleRightPanel,
    addMessage,
    addDiceRoll,
    startCombatPanel,
    endCombatPanel,
    nextTurnPanel,
    addCombatant,
    removeCombatant,
    updateCombatantHP,
    addEnemy,
    updatePan,
    updateZoom
  } = useGame();

  const { rightPanel } = state;
  const [activeTab, setActiveTab] = useState('logs');

 const tabs = [
    { id: 'logs', icon: '📜', ariaLabel: 'Logs' },
    { id: 'combat', icon: '⚔️', ariaLabel: 'Combat' },
    { id: 'bestiary', icon: '🐲', ariaLabel: 'Bestiary' }
  ];

  // Debug logging for toggle function
  const handleToggleClick = () => {
    console.log('Toggle button clicked, current state:', rightPanel.isOpen);
    toggleRightPanel();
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

    // Create enemy object with the calculated position
    const newEnemy = {
      id: `${monster.name}-${Date.now()}`,
      name: monster.name,
      gridX: validPosition.gridX,
      gridY: validPosition.gridY,
      maxHp: monster.hp?.average || 10,
      hp: monster.hp?.average || 10,
      ac: extractAC(monster.ac),
      speed: monster.speed?.walk || 30,
      portraitPath: getMonsterImageWithFallback(monster),
      framePath: null,
      themeColor: '#FF0000',
      isPlayer: false,
      source: monster.source // Store the source for image loading
    };

    // Add the enemy to the game state
    addEnemy(newEnemy);
  };

  const handleSendMessage = (message) => {
    addMessage({
      id: Date.now(),
      text: message,
      timestamp: new Date().toISOString(),
      sender: 'user'
    });
  };

  const handleRollDice = (roll) => {
    addDiceRoll({
      id: Date.now(),
      notation: roll.notation,
      result: roll.result,
      timestamp: new Date().toISOString()
    });
  };

  // Log the state change for debugging
 useEffect(() => {
    console.log('Right panel state changed:', rightPanel.isOpen);
 }, [rightPanel.isOpen]);

  // Combine the CSS translate transform with the scale transform
  const getPanelTransform = () => {
    const scaleTransform = `scale(${state.settings.uiScale})`;
    // We need to apply the translate transform as well, which is handled by CSS classes
    // Since inline styles override CSS, we need to handle this differently
    return scaleTransform;
  };

  return (
    <>
      {/* Toggle button - always visible at left edge */}
      <button
        className="right-panel-toggle"
        onClick={handleToggleClick}
        aria-label={rightPanel.isOpen ? 'Close panel' : 'Open panel'}
      >
        <span className="toggle-icon">{rightPanel.isOpen ? '›' : '‹'}</span>
      </button>

      {/* Main panel - always fills full screen height, no scaling applied */}
      <div
        className={`right-side-panel ${rightPanel.isOpen ? 'open' : ''}`}
        style={{
          // Always fill full viewport - ignore UI scale for the panel container
          height: '100vh',
          minHeight: '100vh',
          maxHeight: '100vh',
          top: 0,
          right: 0,
          position: 'fixed',
          // Store scale as CSS variable for any children that want to use it
          '--ui-scale': state.settings.uiScale || 1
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
              messages={rightPanel.messages}
              diceRolls={rightPanel.diceRolls}
              onSendMessage={handleSendMessage}
              onRollDice={handleRollDice}
            />
          )}
          {activeTab === 'combat' && (
            <CombatPanel
              combatants={rightPanel.combatants}
              currentTurn={rightPanel.currentTurn}
              round={rightPanel.round}
              isActive={rightPanel.combatActive}
              onStartCombat={startCombatPanel}
              onEndCombat={endCombatPanel}
              onNextTurn={nextTurnPanel}
              onAddCombatant={addCombatant}
              onRemoveCombatant={removeCombatant}
              onUpdateHP={updateCombatantHP}
              onAddCondition={(id) => console.log('Add condition:', id)}
              onRemoveCondition={(id) => console.log('Remove condition:', id)}
              onReorder={(order) => console.log('Reorder:', order)}
            />
          )}
          {activeTab === 'bestiary' && (
            <BestiaryPanel onAddToMap={handleAddMonsterToMap} />
          )}
        </div>
      </div>
    </>
  );
};

export default RightSidePanel;
