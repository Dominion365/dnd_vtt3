/**
 * UI Reducer - Handles all UI, settings, panel, and window management actions
 */

import { wallBlocksSight } from '../../../utils/mapLoader';
import { calculatePhysicalGridSize } from '../coordinateUtils';

/**
 * UI action types handled by this reducer:
 * - UPDATE_SETTINGS
 * - SET_DRAGGING, SET_MOUSE_POSITION, TOGGLE_MOVEMENT_GRID
 * - UPDATE_ZOOM, RESET_ZOOM, UPDATE_PAN, TOGGLE_BATTLEMAP_ROTATION
 * - UPDATE_HUD_POSITION, TOGGLE_HUD_FLIP, RESET_HUD_POSITIONS, UPDATE_HUD_SETTINGS
 * - UPDATE_GAUNTLET_HUD_SETTINGS
 * - SET_DUMMY_TOKEN_MODE, UPDATE_DUMMY_TOKENS, UPDATE_DUMMY_TOKEN_CONFIG
 * - SET_DICE_RESULT, CLEAR_DICE_RESULT
 * - TOGGLE_MENU, SET_MENU_ORIENTATION
 * - TOGGLE_RIGHT_PANEL, SET_RIGHT_PANEL_SECTION
 * - TOGGLE_MUSIC_WIDGET, UPDATE_MUSIC_PLAYER_STATE
 * - ADD_MESSAGE, ADD_DICE_ROLL, ADD_DICE_ROLL_LOG, ADD_CHAT_MESSAGE
 * - CLEAR_CHAT_LOGS, CLEAR_DICE_LOGS
 * - START_COMBAT_PANEL, END_COMBAT_PANEL, NEXT_TURN_PANEL
 * - ADD_COMBATANT, REMOVE_COMBATANT, UPDATE_COMBATANT_HP
 * - ADD_ENEMY, ADD_CHARACTER_TOKEN, REMOVE_CHARACTER
 * - Character sheet actions: OPEN_CHARACTER_SHEET, CLOSE_CHARACTER_SHEET, etc.
 * - PC sheet actions: OPEN_PC_SHEET, CLOSE_PC_SHEET, etc.
 * - Entity instance actions: ADD_ENTITY_TEMPLATE, ADD_ENTITY_INSTANCE, etc.
 * - SHOW_3D_DICE, HIDE_3D_DICE
 * - TOGGLE_EDIT_MODE
 * - Demo/Gauntlet mode: START_DEMO_MODE, END_DEMO_MODE, START_GAUNTLET_MODE, etc.
 * - RESET_GAME_FOR_DEMO, RESET_GAME_FOR_GAUNTLET, LOAD_SAVED_GAME
 */

export const uiReducer = (state, action) => {
  switch (action.type) {
    case 'UPDATE_SETTINGS':
      const { gridSize, gridOffsetX, gridOffsetY, ...settingsPayload } = action.payload;
      
      // Calculate physical grid size if enabled and not manual
      const physicalGridSize = settingsPayload.physicalGridSize && settingsPayload.physicalGridSize !== 'manual' && settingsPayload.physicalGridSize !== 'freegrid'
        ? calculatePhysicalGridSize(settingsPayload.physicalGridSize)
        : null;
      
      const newSettings = {
        ...state.settings,
        ...settingsPayload
      };
      // Save settings to localStorage
      localStorage.setItem('neonStrikersSettings', JSON.stringify(newSettings));
      
      // Update grid configuration if grid size changes
      let updatedGridConfig = state.gridConfiguration;
      let effectiveGridSize = physicalGridSize || gridSize || state.gridSize;
      let needsWallRecalculation = false;
      
      if (gridSize !== undefined || physicalGridSize || settingsPayload.physicalGridSize) {
        
        // Recalculate grid dimensions based on mode
        const isFreeGrid = newSettings.physicalGridSize === 'freegrid';
        const isManualMode = newSettings.physicalGridSize === 'manual';
        let newGridColumns = state.gridConfiguration.gridColumns;
        let newGridRows = state.gridConfiguration.gridRows;
        
        if (isFreeGrid) {
          newGridColumns = Math.floor(window.innerWidth / effectiveGridSize);
          newGridRows = Math.floor(window.innerHeight / effectiveGridSize);
        } else if (isManualMode) {
          // Manual mode: Keep existing rows/cols
        } else if (settingsPayload.physicalGridSize && settingsPayload.physicalGridSize !== 'manual' && settingsPayload.physicalGridSize !== 'freegrid') {
          // User is ACTIVELY changing physicalGridSize: Calculate based on screen size, ignore map dimensions
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          newGridColumns = Math.floor(canvasWidth / effectiveGridSize);
          newGridRows = Math.floor(canvasHeight / effectiveGridSize);
        } else if (state.gridConfiguration.mapPixelWidth && state.gridConfiguration.mapPixelHeight) {
          // Default: Use map dimensions for calculation (preserves JSON loading)
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          const mapAspect = state.gridConfiguration.mapPixelWidth / state.gridConfiguration.mapPixelHeight;
          const canvasAspect = canvasWidth / canvasHeight;
          
          let renderedMapWidth, renderedMapHeight;
          if (canvasAspect > mapAspect) {
            renderedMapHeight = canvasHeight;
            renderedMapWidth = canvasHeight * mapAspect;
          } else {
            renderedMapWidth = canvasWidth;
            renderedMapHeight = canvasWidth / mapAspect;
          }
          
          newGridColumns = Math.round(renderedMapWidth / effectiveGridSize);
          newGridRows = Math.round(renderedMapHeight / effectiveGridSize);
        }
        
        updatedGridConfig = {
          ...state.gridConfiguration,
          gridCellSize: effectiveGridSize,
          gridColumns: newGridColumns,
          gridRows: newGridRows
        };
        
        needsWallRecalculation = true;
      }
      if (gridOffsetX !== undefined || gridOffsetY !== undefined) {
        updatedGridConfig = {
          ...updatedGridConfig,
          gridOffsetX: gridOffsetX !== undefined ? gridOffsetX : state.gridConfiguration.gridOffsetX,
          gridOffsetY: gridOffsetY !== undefined ? gridOffsetY : state.gridConfiguration.gridOffsetY
        };
      }
      
      // Recalculate sight blocking grid if grid configuration changed
      let updatedSightBlockingGrid = state.sightBlockingGrid;
      if (needsWallRecalculation && state.mapWalls && state.mapDataDimensions) {
        updatedSightBlockingGrid = new Map();
        const gridMaxX = updatedGridConfig.gridColumns - 1;
        const gridMaxY = updatedGridConfig.gridRows - 1;
        
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            updatedSightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        const sightBlockingWalls = state.mapWalls.filter(wallBlocksSight);
        const dimensions = state.mapDataDimensions;
        
        if (dimensions.wallExtents) {
          const padding = dimensions.padding || 0;
          const paddingOffsetX = (dimensions.width || 0) * padding;
          const paddingOffsetY = (dimensions.height || 0) * padding;
          const wallExtents = dimensions.wallExtents;
          const wallWidth = wallExtents.maxX - wallExtents.minX;
          const wallHeight = wallExtents.maxY - wallExtents.minY;
          
          sightBlockingWalls.forEach(wall => {
            if (!wall.c || wall.c.length !== 4) return;
            
            const [x0, y0, x1, y1] = wall.c;
            
            const adjustedX0 = x0 - paddingOffsetX;
            const adjustedY0 = y0 - paddingOffsetY;
            const adjustedX1 = x1 - paddingOffsetX;
            const adjustedY1 = y1 - paddingOffsetY;
            
            const relativeX0 = adjustedX0 - wallExtents.minX;
            const relativeY0 = adjustedY0 - wallExtents.minY;
            const relativeX1 = adjustedX1 - wallExtents.minX;
            const relativeY1 = adjustedY1 - wallExtents.minY;
            
            const gridX0 = Math.floor((relativeX0 / wallWidth) * updatedGridConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * updatedGridConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * updatedGridConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * updatedGridConfig.gridRows);
            
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < updatedGridConfig.gridColumns && y >= 0 && y < updatedGridConfig.gridRows) {
                updatedSightBlockingGrid.set(`${x},${y}`, true);
              }
              
              if (x === gridX1 && y === gridY1) break;
              
              const e2 = 2 * err;
              if (e2 > -dy) {
                err -= dy;
                x += sx;
              }
              if (e2 < dx) {
                err += dx;
                y += sy;
              }
            }
          });
        }
      }
      
      const updatedMapDimensions = (gridSize !== undefined || physicalGridSize)
        ? { width: updatedGridConfig.gridColumns, height: updatedGridConfig.gridRows }
        : state.mapDimensions;
      
      // Save gridSize to localStorage when it changes
      if (gridSize !== undefined) {
        localStorage.setItem('neonStrikersGridSize', gridSize.toString());
      } else if (physicalGridSize) {
        localStorage.setItem('neonStrikersGridSize', physicalGridSize.toString());
      }
      
      // Clear legacy dice result when toggling 3D dice setting to prevent stale results showing
      const clearDiceOnToggle = settingsPayload.use3DDice !== undefined && settingsPayload.use3DDice !== state.settings.use3DDice;
      
      return {
        ...state,
        ...(gridSize !== undefined && { gridSize }),
        ...(gridOffsetX !== undefined && { gridOffsetX }),
        ...(gridOffsetY !== undefined && { gridOffsetY }),
        ...(physicalGridSize && { gridSize: physicalGridSize }),
        settings: newSettings,
        gridConfiguration: updatedGridConfig,
        mapDimensions: updatedMapDimensions,
        sightBlockingGrid: updatedSightBlockingGrid,
        // Clear stale dice results when toggling 3D dice mode
        ...(clearDiceOnToggle && { currentDiceRoll: null })
      };
    
    case 'SET_DRAGGING':
      return {
        ...state,
        isDragging: action.payload.isDragging,
        dragStartX: action.payload.x || state.dragStartX,
        dragStartY: action.payload.y || state.dragStartY
      };
    
    case 'SET_MOUSE_POSITION':
      return {
        ...state,
        mouseX: action.payload.x,
        mouseY: action.payload.y
      };
    
    case 'TOGGLE_MOVEMENT_GRID':
      return {
        ...state,
        showMovementGrid: action.payload
      };
    
    case 'UPDATE_ZOOM':
      // Validate and bound zoom scale to prevent extreme values
      const newZoomScale = Math.max(0.1, Math.min(5.0, action.payload));
      return {
        ...state,
        zoomScale: newZoomScale
      };
    
    case 'RESET_ZOOM':
      return {
        ...state,
        zoomScale: 1.0,
        panOffsetX: 0,
        panOffsetY: 0
      };
    
    case 'UPDATE_PAN':
      return {
        ...state,
        panOffsetX: action.payload.x,
        panOffsetY: action.payload.y
      };
    
    case 'TOGGLE_BATTLEMAP_ROTATION':
      return {
        ...state,
        battlemapRotation: (state.battlemapRotation + 180) % 360
      };
    
    case 'UPDATE_HUD_POSITION':
      return {
        ...state,
        hudPositions: {
          ...state.hudPositions,
          [action.payload.charId]: {
            x: action.payload.x,
            y: action.payload.y
          }
        }
      };
    
    case 'TOGGLE_HUD_FLIP':
      return {
        ...state,
        hudFlipped: {
          ...state.hudFlipped,
          [action.payload.charId]: !state.hudFlipped[action.payload.charId]
        }
      };
    
    case 'RESET_HUD_POSITIONS':
      return {
        ...state,
        hudPositions: {},
        hudFlipped: {}
      };
    
    case 'UPDATE_HUD_SETTINGS':
      return {
        ...state,
        hudSettings: {
          ...state.hudSettings,
          [action.payload.corner]: {
            ...state.hudSettings[action.payload.corner],
            ...action.payload.settings,
          },
        },
      };

    case 'UPDATE_GAUNTLET_HUD_SETTINGS':
      return {
        ...state,
        gauntletHudSettings: {
          ...state.gauntletHudSettings,
          [action.payload.corner]: {
            ...state.gauntletHudSettings[action.payload.corner],
            ...action.payload.settings,
          },
        },
      };

    case 'SET_DUMMY_TOKEN_MODE':
      return {
        ...state,
        dummyTokenMode: action.payload
      };
    
    case 'UPDATE_DUMMY_TOKENS':
      return {
        ...state,
        dummyTokens: action.payload
      };
    
    case 'UPDATE_DUMMY_TOKEN_CONFIG':
      return {
        ...state,
        dummyTokenConfig: { ...state.dummyTokenConfig, ...action.payload }
      };
    
    case 'SET_DICE_RESULT':
      return {
        ...state,
        currentDiceRoll: action.payload
      };
    
    case 'CLEAR_DICE_RESULT':
      return {
        ...state,
        currentDiceRoll: null
      };
    
    case 'TOGGLE_MENU':
      return {
        ...state,
        menuOpen: action.payload.isOpen !== undefined ? action.payload.isOpen : !state.menuOpen,
        menuOrientation: action.payload.orientation !== undefined ? action.payload.orientation : state.menuOrientation
      };
    
    case 'SET_MENU_ORIENTATION':
      return {
        ...state,
        menuOrientation: action.payload
      };
    
    case 'TOGGLE_RIGHT_PANEL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          isOpen: !state.rightPanel.isOpen
        }
      };

    case 'TOGGLE_MUSIC_WIDGET':
      return {
        ...state,
        showMusicWidget: !state.showMusicWidget
      };

    case 'UPDATE_MUSIC_PLAYER_STATE':
      return {
        ...state,
        musicPlayerState: {
          ...state.musicPlayerState,
          ...action.payload
        }
      };
    
    case 'SET_RIGHT_PANEL_SECTION':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          activeSection: action.payload
        }
      };
    
    case 'ADD_MESSAGE':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [...state.rightPanel.chatLogs, action.payload]
        }
      };
    
    case 'ADD_DICE_ROLL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: [...state.rightPanel.diceRolls, action.payload]
        }
      };
    
    case 'ADD_DICE_ROLL_LOG':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: [...state.rightPanel.diceRolls, action.payload]
        }
      };
    
    case 'ADD_CHAT_MESSAGE':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [...state.rightPanel.chatLogs, action.payload]
        }
      };
    
    case 'CLEAR_CHAT_LOGS':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: []
        }
      };
    
    case 'CLEAR_DICE_LOGS':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: []
        }
      };
    
    case 'CLEAR_HUD_LOGS': {
      // Clear logs based on type: 'chat', 'dice', or 'combat'
      const { logType } = action.payload;
      
      if (logType === 'chat') {
        // Clear chat messages (excluding combat and dice/roll types)
        return {
          ...state,
          rightPanel: {
            ...state.rightPanel,
            chatLogs: state.rightPanel.chatLogs.filter(msg => 
              msg.type === 'combat' || msg.type === 'roll' || msg.type === 'dice'
            )
          }
        };
      } else if (logType === 'dice') {
        // Clear dice rolls and roll-type messages
        return {
          ...state,
          rightPanel: {
            ...state.rightPanel,
            chatLogs: state.rightPanel.chatLogs.filter(msg => 
              msg.type !== 'roll' && msg.type !== 'dice'
            ),
            diceRolls: []
          }
        };
      } else if (logType === 'combat') {
        // Clear combat messages only
        return {
          ...state,
          rightPanel: {
            ...state.rightPanel,
            chatLogs: state.rightPanel.chatLogs.filter(msg => msg.type !== 'combat')
          }
        };
      }
      
      return state;
    }
    
    case 'START_COMBAT_PANEL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatActive: true,
          round: 1,
          currentTurn: 0
        }
      };
    
    case 'END_COMBAT_PANEL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatActive: false,
          combatants: [],
          currentTurn: 0,
          round: 1
        }
      };
    
    case 'NEXT_TURN_PANEL':
      const nextTurn = (state.rightPanel.currentTurn + 1) % state.rightPanel.combatants.length;
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          currentTurn: nextTurn,
          round: nextTurn === 0 ? state.rightPanel.round + 1 : state.rightPanel.round
        }
      };
    
    case 'ADD_COMBATANT':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: [...state.rightPanel.combatants, action.payload]
        }
      };
    
    case 'REMOVE_COMBATANT':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: state.rightPanel.combatants.filter(c => c.id !== action.payload)
        }
      };
    
    case 'UPDATE_COMBATANT_HP':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: state.rightPanel.combatants.map(c =>
            c.id === action.payload.id ? { ...c, hp: action.payload.hp } : c
          )
        }
      };
    
    case 'ADD_ENEMY':
      return {
        ...state,
        enemies: [...state.enemies, action.payload]
      };
    
    case 'ADD_CHARACTER_TOKEN':
      return {
        ...state,
        characters: [...state.characters, action.payload]
      };
    
    case 'REMOVE_CHARACTER':
      return {
        ...state,
        characters: state.characters.filter(char => char.id !== action.payload),
        enemies: state.enemies.filter(enemy => enemy.id !== action.payload),
        selectedChar: state.selectedChar?.id === action.payload ? null : state.selectedChar
      };
    
    // Character sheet actions
    case 'OPEN_CHARACTER_SHEET':
      const newSheets = new Map(state.characterSheets);
      const { instanceId, templateId, position } = action.payload;
      
      if (newSheets.has(instanceId)) {
        const existingSheet = newSheets.get(instanceId);
        const maxZ = Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0);
        newSheets.set(instanceId, {
          ...existingSheet,
          minimized: false,
          zIndex: maxZ + 1
        });
      } else if (templateId) {
        let existingInstanceId = null;
        for (const [id, sheetData] of newSheets.entries()) {
          const instance = state.entityInstances.get(id);
          if (instance && instance.templateId === templateId) {
            existingInstanceId = id;
            break;
          }
        }
        
        if (existingInstanceId) {
          const existingSheet = newSheets.get(existingInstanceId);
          const maxZ = Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0);
          newSheets.set(existingInstanceId, {
            ...existingSheet,
            minimized: false,
            zIndex: maxZ + 1
          });
        } else {
          newSheets.set(instanceId, {
            position: position || { x: 100, y: 100 },
            minimized: false,
            zIndex: Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0) + 1
          });
        }
      } else {
        newSheets.set(instanceId, {
          position: position || { x: 100, y: 100 },
          minimized: false,
          zIndex: Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0) + 1
        });
      }
      
      return {
        ...state,
        characterSheets: newSheets
      };
    
    case 'CLOSE_CHARACTER_SHEET':
      const sheetsAfterClose = new Map(state.characterSheets);
      sheetsAfterClose.delete(action.payload.instanceId);
      return {
        ...state,
        characterSheets: sheetsAfterClose
      };
    
    case 'UPDATE_SHEET_POSITION':
      const sheetsAfterMove = new Map(state.characterSheets);
      const sheet = sheetsAfterMove.get(action.payload.instanceId);
      if (sheet) {
        sheetsAfterMove.set(action.payload.instanceId, {
          ...sheet,
          position: action.payload.position
        });
      }
      return {
        ...state,
        characterSheets: sheetsAfterMove
      };
    
    case 'MINIMIZE_SHEET':
      const sheetsAfterMinimize = new Map(state.characterSheets);
      const sheetToMinimize = sheetsAfterMinimize.get(action.payload.instanceId);
      if (sheetToMinimize) {
        sheetsAfterMinimize.set(action.payload.instanceId, {
          ...sheetToMinimize,
          minimized: true
        });
      }
      return {
        ...state,
        characterSheets: sheetsAfterMinimize
      };
    
    case 'MINIMIZE_PC_SHEET':
      const pcSheetsAfterMinimize = new Map(state.pcSheets);
      const pcSheetToMinimize = pcSheetsAfterMinimize.get(action.payload);
      if (pcSheetToMinimize) {
        pcSheetsAfterMinimize.set(action.payload, {
          ...pcSheetToMinimize,
          minimized: true
        });
      }
      return {
        ...state,
        pcSheets: pcSheetsAfterMinimize
      };
      
    case 'RESTORE_PC_SHEET':
      const pcSheetsAfterRestore = new Map(state.pcSheets);
      const pcSheetToRestore = pcSheetsAfterRestore.get(action.payload);
      if (pcSheetToRestore) {
        pcSheetsAfterRestore.set(action.payload, {
          ...pcSheetToRestore,
          minimized: false
        });
      }
      
      return {
        ...state,
        pcSheets: pcSheetsAfterRestore
      };
    
    case 'BRING_SHEET_TO_FRONT':
      const sheetsAfterFront = new Map(state.characterSheets);
      const newMaxZIndex = state.maxWindowZIndex + 1;
      const sheetToFront = sheetsAfterFront.get(action.payload.instanceId);
      
      if (sheetToFront) {
        sheetsAfterFront.set(action.payload.instanceId, {
          ...sheetToFront,
          zIndex: newMaxZIndex
        });
      }
      return {
        ...state,
        characterSheets: sheetsAfterFront,
        maxWindowZIndex: newMaxZIndex
      };
    
    case 'ADD_ENTITY_TEMPLATE':
      const newTemplates = new Map(state.entityTemplates);
      newTemplates.set(action.payload.id, action.payload.template);
      return {
        ...state,
        entityTemplates: newTemplates
      };
    
    case 'ADD_ENTITY_INSTANCE':
      const newInstances = new Map(state.entityInstances);
      newInstances.set(action.payload.id, action.payload.instance);
      return {
        ...state,
        entityInstances: newInstances
      };
    
    case 'UPDATE_INSTANCE_HP':
      const instancesAfterHP = new Map(state.entityInstances);
      const instance = instancesAfterHP.get(action.payload.instanceId);
      if (instance) {
        instancesAfterHP.set(action.payload.instanceId, {
          ...instance,
          currentHP: Math.max(0, Math.min(instance.maxHP, action.payload.currentHP)),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterHP
      };
    
    case 'TOGGLE_CONDITION':
      const instancesAfterCondition = new Map(state.entityInstances);
      const instanceWithCondition = instancesAfterCondition.get(action.payload.instanceId);
      if (instanceWithCondition) {
        const conditions = [...instanceWithCondition.conditions];
        const idx = conditions.indexOf(action.payload.condition);
        if (idx >= 0) {
          conditions.splice(idx, 1);
        } else {
          conditions.push(action.payload.condition);
        }
        instancesAfterCondition.set(action.payload.instanceId, {
          ...instanceWithCondition,
          conditions,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterCondition
      };
    
    case 'UPDATE_TEMP_HP':
      const instancesAfterTempHP = new Map(state.entityInstances);
      const instanceWithTempHP = instancesAfterTempHP.get(action.payload.instanceId);
      if (instanceWithTempHP) {
        instancesAfterTempHP.set(action.payload.instanceId, {
          ...instanceWithTempHP,
          tempHP: Math.max(0, action.payload.tempHP),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterTempHP
      };
    
    case 'UPDATE_DEATH_SAVES':
      const instancesAfterDeathSaves = new Map(state.entityInstances);
      const instanceWithDeathSaves = instancesAfterDeathSaves.get(action.payload.instanceId);
      if (instanceWithDeathSaves) {
        instancesAfterDeathSaves.set(action.payload.instanceId, {
          ...instanceWithDeathSaves,
          deathSaves: action.payload.deathSaves,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterDeathSaves
      };
    
    case 'UPDATE_EXHAUSTION':
      const instancesAfterExhaustion = new Map(state.entityInstances);
      const instanceWithExhaustion = instancesAfterExhaustion.get(action.payload.instanceId);
      if (instanceWithExhaustion) {
        instancesAfterExhaustion.set(action.payload.instanceId, {
          ...instanceWithExhaustion,
          exhaustionLevel: Math.max(0, Math.min(6, action.payload.exhaustionLevel)),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterExhaustion
      };
    
    case 'OPEN_PC_SHEET':
      const newPCSheets = new Map(state.pcSheets);
      const { characterId, initialTab } = action.payload;
      
      const newPCMaxZ = state.maxWindowZIndex + 1;
      
      if (newPCSheets.has(characterId)) {
        const existingSheet = newPCSheets.get(characterId);
        newPCSheets.set(characterId, {
          ...existingSheet,
          minimized: false,
          zIndex: newPCMaxZ
        });
      } else {
        newPCSheets.set(characterId, {
          position: { x: 100, y: 100 },
          minimized: false,
          zIndex: newPCMaxZ,
          activeTab: initialTab || 'details'
        });
      }
      
      return {
        ...state,
        pcSheets: newPCSheets,
        activeCharacterId: characterId,
        maxWindowZIndex: newPCMaxZ
      };
    
    case 'CLOSE_PC_SHEET':
      const pcSheetsAfterClose = new Map(state.pcSheets);
      pcSheetsAfterClose.delete(action.payload);
      return {
        ...state,
        pcSheets: pcSheetsAfterClose
      };
    
    case 'UPDATE_PC_SHEET_POSITION':
      const pcSheetsAfterMove = new Map(state.pcSheets);
      const pcSheet = pcSheetsAfterMove.get(action.payload.characterId);
      if (pcSheet) {
        pcSheetsAfterMove.set(action.payload.characterId, {
          ...pcSheet,
          position: action.payload.position
        });
      }
      return {
        ...state,
        pcSheets: pcSheetsAfterMove
      };
    
    case 'BRING_PC_SHEET_TO_FRONT':
      const pcSheetsAfterFront = new Map(state.pcSheets);
      const newPCMaxZIndex = state.maxWindowZIndex + 1;
      const pcSheetToFront = pcSheetsAfterFront.get(action.payload);
      
      if (pcSheetToFront) {
        pcSheetsAfterFront.set(action.payload, {
          ...pcSheetToFront,
          zIndex: newPCMaxZIndex
        });
      }
      return {
        ...state,
        pcSheets: pcSheetsAfterFront,
        maxWindowZIndex: newPCMaxZIndex
      };
    
    case 'UPDATE_MAX_WINDOW_ZINDEX':
      return {
        ...state,
        maxWindowZIndex: Math.max(state.maxWindowZIndex, action.payload)
      };
    
    // Dice system actions
    case 'SHOW_3D_DICE':
      return {
        ...state,
        diceState: {
          active: true,
          notation: action.payload.notation,
          autoRoll: action.payload.autoRoll ?? true,
          onComplete: action.payload.onComplete || null,
          result: null,
          rollTrigger: state.diceState.rollTrigger + 1,
          // Enhanced properties for Gauntlet mode
          position: action.payload.position || 'center',
          rollerId: action.payload.rollerId || null,
          rollerName: action.payload.rollerName || null,
          rollerToken: action.payload.rollerToken || null,
          rollType: action.payload.rollType || null,
          rollLabel: action.payload.rollLabel || null,
          modifier: action.payload.modifier || 0,
          diceColor: action.payload.diceColor || null,
          diceScale: action.payload.diceScale || null, // Individual player dice scale
          showPopup: action.payload.showPopup ?? true,
          popupDuration: action.payload.popupDuration || 3000,
        }
      };
    
    case 'HIDE_3D_DICE':
      return {
        ...state,
        diceState: {
          ...state.diceState,
          active: false,
          showPopup: false
        }
      };
    
    case 'SET_DICE_POPUP':
      return {
        ...state,
        diceState: {
          ...state.diceState,
          showPopup: action.payload.show,
          result: action.payload.result || state.diceState.result
        }
      };
    
    case 'CLEAR_DICE_POPUP':
      return {
        ...state,
        diceState: {
          ...state.diceState,
          showPopup: false
        }
      };
    
    // Turn notification actions
    case 'SHOW_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          visible: true,
          entity: action.payload.entity,
          actionText: action.payload.actionText || null,
          isPlayerTurn: action.payload.isPlayerTurn ?? false,
          rollInfo: action.payload.rollInfo || null,
          duration: action.payload.duration || 4000
        }
      };
    
    case 'HIDE_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          ...state.turnNotification,
          visible: false
        }
      };
    
    case 'UPDATE_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          ...state.turnNotification,
          ...action.payload
        }
      };
    
    // Combat message for chat logging
    case 'ADD_COMBAT_MESSAGE':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [
            ...state.rightPanel.chatLogs,
            {
              id: Date.now(),
              type: 'combat',
              sender: action.payload.sender,
              content: action.payload.content,
              rollData: action.payload.rollData || null,
              timestamp: Date.now()
            }
          ]
        }
      };
    
    case 'TOGGLE_EDIT_MODE':
      return { ...state, editMode: !state.editMode };

    case 'START_DEMO_MODE':
      return {
        ...state,
        demoModeActive: true
      };

    case 'END_DEMO_MODE':
      return {
        ...state,
        demoModeActive: false
      };

    case 'START_GAUNTLET_MODE':
      return {
        ...state,
        gauntletModeActive: true
      };

    case 'END_GAUNTLET_MODE':
      return {
        ...state,
        gauntletModeActive: false,
        gauntletState: { favor: 0, goals: {}, activeSponsors: [], wave: 1, sponsorTokens: 0 }
      };

    case 'UPDATE_GAUNTLET_STATE':
        return {
            ...state,
            gauntletState: {
                ...state.gauntletState,
                ...action.payload
            }
        };

    case 'ADD_CROWD_FAVOR':
        const oldFavor = state.gauntletState.favor;
        const newFavor = Math.min(100, Math.max(0, oldFavor + action.payload));

        const thresholds = [20, 40, 60, 80, 100];
        let chatMsg = null;
        let rewardAction = null;

        thresholds.forEach(t => {
            if (oldFavor < t && newFavor >= t) {
                chatMsg = `Crowd Favor reached ${t}! Reward unlocked!`;
                rewardAction = 'HEAL_ALL';
            }
        });

        let rewardCharacters = state.characters;
        if (rewardAction === 'HEAL_ALL') {
            rewardCharacters = state.characters.map(c =>
                c.isPlayer ? { ...c, hp: Math.min(c.maxHp, c.hp + 5) } : c
            );
        }

        let newRightPanel = state.rightPanel;
        if (chatMsg) {
             newRightPanel = {
                 ...state.rightPanel,
                 chatLogs: [...state.rightPanel.chatLogs, {
                     sender: 'Announcer',
                     text: chatMsg,
                     type: 'system',
                     timestamp: Date.now()
                 }]
             };
        }

        return {
            ...state,
            characters: rewardCharacters,
            rightPanel: newRightPanel,
            gauntletState: {
                ...state.gauntletState,
                favor: newFavor
            }
        };

    case 'ASSIGN_SECRET_GOAL':
        return {
            ...state,
            gauntletState: {
                ...state.gauntletState,
                goals: {
                    ...state.gauntletState.goals,
                    [action.payload.characterId]: {
                        ...action.payload.goal,
                        progress: 0,
                        completed: false
                    }
                }
            }
        };

    case 'UPDATE_GOAL_PROGRESS': {
        const currentGoal = state.gauntletState.goals[action.payload.characterId];
        if (!currentGoal) return state;

        const wasCompleted = currentGoal.completed;
        const isNowCompleted = action.payload.completed;
        const justCompleted = !wasCompleted && isNowCompleted;

        let newTokens = state.gauntletState.sponsorTokens || 0;
        if (justCompleted) {
            newTokens += 1;
        }

        return {
            ...state,
            gauntletState: {
                ...state.gauntletState,
                sponsorTokens: newTokens,
                goals: {
                    ...state.gauntletState.goals,
                    [action.payload.characterId]: {
                        ...currentGoal,
                        progress: action.payload.progress,
                        completed: action.payload.completed
                    }
                }
            }
        };
    }

    case 'RESET_GAME_FOR_DEMO':
      return {
        ...state,
        characters: [],
        playerCharacters: new Map(),
        enemies: [],
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        activeCharacterId: null,
        pcSheets: new Map(),
        characterSheets: new Map(),
        // Clear any stale dice results
        currentDiceRoll: null
      };

    case 'RESET_GAME_FOR_GAUNTLET':
      return {
        ...state,
        characters: [],
        playerCharacters: new Map(),
        enemies: [],
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        activeCharacterId: null,
        pcSheets: new Map(),
        characterSheets: new Map(),
        // Clear any stale dice results
        currentDiceRoll: null,
        // Clear all HUD chat/dice/combat logs for the new Gauntlet run
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [],
          diceRolls: []
        }
      };

    case 'LOAD_SAVED_GAME':
      return {
        ...state,
        ...action.payload,
        menuOpen: false,
        // Clear any stale dice results from saved games
        currentDiceRoll: null,
        diceState: {
          ...state.diceState,
          ...action.payload.diceState,
          // Reset dice popup state on load
          active: false,
          showPopup: false,
          result: null
        }
      };
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
