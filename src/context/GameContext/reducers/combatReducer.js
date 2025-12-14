/**
 * Combat Reducer - Handles combat, movement, targeting, map, and door actions
 */

import { wallBlocksSight } from '../../../utils/mapLoader';
import { calculatePhysicalGridSize } from '../coordinateUtils';
import { checkGauntletGoal } from '../../../components/Gauntlet/GauntletLogic';
import { initializeCrowdFavor, createFavorHistoryEntry, updateFavorFromCombatEvent } from '../../../utils/crowdFavorCalculation';
import { resolveShowboat, getAvailableShowboatOptions, buildCombatContext } from '../../../systems/ShowboatSystem';
import { 
  attemptGrapple, 
  attemptShove, 
  attemptEscapeGrapple, 
  resolveSavingThrow,
  resolveSkillCheck,
  resolveAbilityCheck,
  resolveContestedCheck,
  CONTEST_TYPES
} from '../../../systems/ContestSystem';
import { updateGridConfiguration } from '../../../utils/coordinateTransform';

    /**
     * Combat and map-related action types handled by this reducer:
     * - SELECT_CHARACTER, HIGHLIGHT_ENTITY, MOVE_CHARACTER
     * - START_COMBAT, END_COMBAT, ADVANCE_TURN, INCREMENT_ACTIONS
     * - UPDATE_HEALTH, UPDATE_HP, UPDATE_STAMINA, COMBAT_LOG, ENTITY_DEFEATED
     * - SET_MOVEMENT_MODE, SET_TARGETING_MODE, SET_INTERACTION_MODE
     * - CANCEL_ALL_MODES, SET_PENDING_MOVEMENT, CONFIRM_MOVEMENT, CANCEL_PENDING_MOVEMENT
     * - RELOAD_WEAPON
     * - UPDATE_FOW, SET_VISION_SYSTEM, UPDATE_EXPLORED_CELLS, CLEAR_EXPLORED_CELLS
     * - SET_MAP, UPDATE_GRID_CONFIGURATION, LOAD_MAP_DATA
     * - TOGGLE_DOOR
     * - CHANGE_TOKEN_SIZE, ADD_TO_COMBAT, REMOVE_FROM_COMBAT, REMOVE_TOKEN
     */

export const combatReducer = (state, action) => {
  switch (action.type) {
    case 'SELECT_CHARACTER':
      return { ...state, selectedChar: action.payload };
    
    case 'HIGHLIGHT_ENTITY':
      return { ...state, highlightedEntity: action.payload };
    
    case 'MOVE_CHARACTER':
      // Support both payload.characterId (direct) and selectedChar (fallback)
      const moveTargetId = action.payload.characterId || state.selectedChar?.id;
      
      // Find the character to move from characters, enemies, or selectedChar
      let charToMove = state.characters.find(c => c.id === moveTargetId) ||
                       state.enemies.find(e => e.id === moveTargetId) ||
                       state.selectedChar;
      
      if (!charToMove) {
        console.warn('[Combat] MOVE_CHARACTER: No character found to move');
        return state;
      }
      
      const movedChar = { 
        ...charToMove, 
        gridX: action.payload.gridX, 
        gridY: action.payload.gridY 
      };
      
      // Update the character in whichever array it belongs to (compare by ID)
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === charToMove.id
            ? movedChar
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === charToMove.id
            ? movedChar
            : enemy
        ),
        selectedChar: state.selectedChar?.id === charToMove.id ? movedChar : state.selectedChar
      };
    
    case 'START_COMBAT':
      return {
        ...state,
        combatState: 'rolling_initiative',
        turnOrder: action.payload?.turnOrder || [],
        currentTurnIndex: 0
      };
    
    case 'END_COMBAT':
      return {
        ...state,
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1
      };
    
    case 'SET_TURN_ORDER':
      // Set the initiative order from initiative rolls
      return {
        ...state,
        turnOrder: action.payload,
        combatState: 'active'
      };

    case 'REORDER_TURN_ORDER':
      // Reorder turn order via touch drag-and-drop
      return {
        ...state,
        turnOrder: action.payload.newTurnOrder,
        currentTurnIndex: action.payload.newCurrentTurnIndex
      };
    
    case 'SET_CURRENT_TURN':
      // Set the current turn to a specific combatant
      const { characterId, turnIndex } = action.payload;
      const targetIndex = turnIndex !== undefined 
        ? turnIndex 
        : state.turnOrder.findIndex(t => t.id === characterId);
      
      // Find and auto-select the character if it's a player
      const targetEntity = state.turnOrder[targetIndex];
      const autoSelectChar = targetEntity?.isPlayer ? targetEntity : state.selectedChar;
      
      return {
        ...state,
        currentTurnIndex: targetIndex >= 0 ? targetIndex : 0,
        actionsTakenThisTurn: 0,
        bonusMovementSquares: 0,
        bonusMovementSquaresUsedThisTurn: 0,
        selectedChar: autoSelectChar
      };
    
    case 'SHOW_TURN_NOTIFICATION':
      // Show a turn notification popup
      return {
        ...state,
        turnNotification: {
          visible: true,
          characterId: action.payload.characterId,
          characterName: action.payload.characterName,
          isPlayer: action.payload.isPlayer,
          timestamp: Date.now()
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

    case 'ADVANCE_TURN':
      const nextIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
      const nextEntity = state.turnOrder[nextIndex];
      
      // Auto-select player characters when their turn starts
      const selectedChar = nextEntity?.isPlayer ? nextEntity : state.selectedChar;
      
      return {
        ...state,
        currentTurnIndex: nextIndex,
        actionsTakenThisTurn: 0,
        bonusMovementSquares: 0,
        bonusMovementSquaresUsedThisTurn: 0,
        selectedChar
      };
    
    case 'END_AI_TURN':
      // Handle end of AI turn - the turn advancement is handled by the calling code
      // This action is dispatched by NewAIController after completing AI actions
      return {
        ...state,
        // Mark that AI has finished its turn - can be used by TutorialFightManager to trigger ADVANCE_TURN
        lastAITurnEnded: {
          enemyId: action.payload?.enemyId,
          timestamp: Date.now()
        }
      };
    
    case 'INCREMENT_ACTIONS':
      return {
        ...state,
        actionsTakenThisTurn: state.actionsTakenThisTurn + 1
      };
    
    case 'UPDATE_HEALTH':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.charId
            ? { ...char, hp: Math.max(0, Math.min(char.maxHp, action.payload.hp)) }
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === action.payload.charId
            ? { ...enemy, hp: Math.max(0, Math.min(enemy.maxHp, action.payload.hp)) }
            : enemy
        )
      };
    
    case 'UPDATE_HP':
      // Goal Check: Damage Ally
      let gauntletStateUpdateHP = state.gauntletState;
      if (state.gauntletModeActive && action.payload.newHp <= 0) {
          const killer = state.turnOrder[state.currentTurnIndex];
          if (killer && killer.isPlayer) {
              const goal = state.gauntletState.goals[killer.id];
              if (goal && !goal.completed) {
                  const check = checkGauntletGoal(goal, { type: 'kill' }, goal.progress);
                  if (check.completed || check.progress !== goal.progress) {
                       gauntletStateUpdateHP = {
                           ...gauntletStateUpdateHP,
                           goals: {
                               ...gauntletStateUpdateHP.goals,
                               [killer.id]: { ...goal, progress: check.progress, completed: check.completed }
                           }
                       };
                  }
              }
          }
      }

      // Helper to update HP on entity (handles both hp and hitPoints formats)
      const updateEntityHp = (entity, newHp) => {
        if (entity.id !== action.payload.entityId) return entity;
        const maxHp = entity.maxHp ?? entity.hitPoints?.max ?? 100;
        const clampedHp = Math.max(0, Math.min(maxHp, newHp));
        return {
          ...entity,
          hp: clampedHp,
          hitPoints: entity.hitPoints ? {
            ...entity.hitPoints,
            current: clampedHp
          } : undefined
        };
      };

      return {
        ...state,
        characters: state.characters.map(char => updateEntityHp(char, action.payload.newHp)),
        enemies: state.enemies.map(enemy => updateEntityHp(enemy, action.payload.newHp)),
        // Also update turnOrder if entity is there (gauntlet mode keeps entities in turnOrder)
        turnOrder: state.turnOrder.map(entity => updateEntityHp(entity, action.payload.newHp)),
        gauntletState: gauntletStateUpdateHP
      };
    
    case 'COMBAT_LOG':
      return state;
    
    case 'ENTITY_DEFEATED':
      return state;
    
    case 'UPDATE_STAMINA':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.charId
            ? { ...char, sp: Math.max(0, Math.min(char.maxSp, action.payload.sp)) }
            : char
        )
      };
    
    case 'CANCEL_ALL_MODES':
      return {
        ...state,
        movementMode: { active: false, characterId: null },
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        interactionMode: { active: false, characterId: null, range: 0 },
        pendingMovement: null
      };
    
    case 'SET_PENDING_MOVEMENT':
      return {
        ...state,
        pendingMovement: action.payload
      };
    
    case 'CONFIRM_MOVEMENT':
      return {
        ...state,
        pendingMovement: null,
        movementMode: { active: false, characterId: null },
        actionsTakenThisTurn: state.actionsTakenThisTurn + 1
      };
    
    case 'CANCEL_PENDING_MOVEMENT':
      if (state.pendingMovement) {
        return {
          ...state,
          characters: state.characters.map(char =>
            char.id === state.pendingMovement.characterId
              ? { ...char, gridX: state.pendingMovement.fromX, gridY: state.pendingMovement.fromY }
              : char
          ),
          pendingMovement: null
        };
      }
      return { ...state, pendingMovement: null };
    
    // ========================================================================
    // PENDING ACTION SYSTEM (for attack/spell confirmation)
    // ========================================================================
    
    case 'SET_PENDING_ACTION':
      // Set a pending action that needs confirmation
      return {
        ...state,
        pendingAction: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'CONFIRM_PENDING_ACTION':
      // Confirm and clear the pending action (execution happens in component)
      return {
        ...state,
        pendingAction: null
      };
    
    case 'CANCEL_PENDING_ACTION':
      // Cancel the pending action without executing
      return {
        ...state,
        pendingAction: null,
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 }
      };
    
    case 'SHOW_ACTION_RESULT_POPUP':
      // Show the action result popup (on both top and bottom of screen)
      return {
        ...state,
        actionResultPopup: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'HIDE_ACTION_RESULT_POPUP':
      return {
        ...state,
        actionResultPopup: null
      };
    
    case 'SHOW_AI_ACTION':
      // Show AI action notification (what the monster is doing)
      return {
        ...state,
        aiActionNotification: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'HIDE_AI_ACTION':
      return {
        ...state,
        aiActionNotification: null
      };
    
    case 'RELOAD_WEAPON':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.characterId
            ? {
                ...char,
                inventory: {
                  ...char.inventory,
                  equipped: {
                    ...char.inventory?.equipped,
                    main_hand: char.inventory?.equipped?.main_hand
                      ? {
                          ...char.inventory.equipped.main_hand,
                          currentAmmo: action.payload.newAmmo
                        }
                      : char.inventory?.equipped?.main_hand
                  }
                }
              }
            : char
        )
      };
    
    case 'SET_MOVEMENT_MODE':
      return {
        ...state,
        movementMode: {
          active: action.payload.active,
          characterId: action.payload.characterId
        }
      };
    
    case 'SET_TARGETING_MODE':
      // Enhanced targeting mode with full action data for Phase 2
      return {
        ...state,
        targetingMode: {
          active: action.payload.active,
          attackType: action.payload.attackType,
          characterId: action.payload.characterId,
          range: action.payload.range || 0,
          aoeSize: action.payload.aoeSize || 0,
          // Enhanced action data
          actionData: action.payload.actionData || action.payload.attackData || null,
          actionType: action.payload.actionType || action.payload.type || null,
          actionName: action.payload.actionName || action.payload.actionData?.name || null,
          actionIcon: action.payload.actionIcon || action.payload.actionData?.icon || null,
          damageDice: action.payload.damageDice || action.payload.actionData?.damageDice || null,
          damageType: action.payload.damageType || action.payload.actionData?.damageType || null,
          attackBonus: action.payload.attackBonus || action.payload.actionData?.attackBonus || null,
          spellLevel: action.payload.spellLevel || null,
          hoveredTargetId: null,
          validTargets: action.payload.validTargets || []
        }
      };
    
    // ========================================================================
    // SPELL TARGETING MODE (Phase 4)
    // ========================================================================
    
    case 'START_SPELL_TARGETING': {
      // Set up targeting mode for spell casting
      const { spell, slotLevel, casterId, casterName } = action.payload;
      
      // Find the caster to get position for range calculations
      const spellCaster = state.characters.find(c => c.id === casterId) ||
                          state.turnOrder.find(t => t.id === casterId);
      
      // Determine targeting type from spell data
      const spellRange = spell.range?.distance?.amount || 0;
      const isAoE = spell.areaTags?.includes('sphere') || 
                    spell.areaTags?.includes('cone') || 
                    spell.areaTags?.includes('line') ||
                    spell.areaTags?.includes('cube') ||
                    spell.range?.distance?.type === 'self';
      const aoeSize = spell.areaTags ? (spell.range?.distance?.amount || 20) : 0;
      
      // Calculate AoE size from spell entries if available
      let effectRadius = 0;
      if (spell.areaTags?.includes('sphere') && spell.entries) {
        // Try to extract radius from spell description
        const radiusMatch = JSON.stringify(spell.entries).match(/(\d+)-foot[- ]radius/i);
        if (radiusMatch) {
          effectRadius = parseInt(radiusMatch[1]);
        }
      }
      
      return {
        ...state,
        targetingMode: {
          active: true,
          attackType: isAoE ? 'spell_aoe' : 'spell',
          characterId: casterId,
          range: spellRange / 5 || 12, // Convert feet to grid squares, default 60ft range
          aoeSize: effectRadius || aoeSize,
          aoeShape: spell.areaTags?.[0] || null, // 'sphere', 'cone', 'line', 'cube'
          // Enhanced action data for confirmation popup
          actionData: spell,
          actionType: slotLevel === 0 ? 'CAST_CANTRIP' : 'CAST_SPELL',
          actionName: spell.name,
          actionIcon: '✨',
          damageDice: null, // Will be calculated when targeting completes
          damageType: null,
          attackBonus: null,
          spellLevel: slotLevel,
          hoveredTargetId: null,
          validTargets: [],
          // Spell-specific data
          requiresConcentration: spell.concentration || spell.duration?.[0]?.concentration || false,
          isRitual: spell.ritual || false
        },
        spellCastingState: {
          active: true,
          casterId: casterId,
          caster: spellCaster,
          spell: spell,
          spellLevel: slotLevel,
          casterStats: null,
          targetingMode: {
            type: isAoE ? 'aoe' : (spell.range?.distance?.type === 'self' ? 'self' : 'single'),
            range: spellRange,
            size: effectRadius || aoeSize,
            shape: spell.areaTags?.[0] || null
          }
        }
      };
    }
    
    case 'CANCEL_SPELL_TARGETING':
      return {
        ...state,
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        spellCastingState: {
          active: false,
          casterId: null,
          caster: null,
          spell: null,
          spellLevel: null,
          casterStats: null,
          targetingMode: null
        }
      };
    
    case 'TRIGGER_SPELL_ANIMATION':
      // Connect spell animation dispatch to lastSpellCast state for GameBoard to render
      return {
        ...state,
        lastSpellCast: {
          spellName: action.payload.spellName,
          animationConfig: action.payload.animationConfig,
          caster: action.payload.caster,
          targets: action.payload.targets,
          timestamp: Date.now()
        }
      };

    case 'TRIGGER_SPELL_CHARGE':
      // Trigger spell charge animation before the actual spell cast
      return {
        ...state,
        spellCharge: {
          casterPosition: action.payload.casterPosition,
          chargeEffectType: action.payload.chargeEffectType,
          colorConfig: action.payload.colorConfig,
          spellName: action.payload.spellName,
          timestamp: Date.now()
        }
      };

    case 'CLEAR_SPELL_CHARGE':
      return {
        ...state,
        spellCharge: null
      };
    
    case 'CLEAR_SPELL_ANIMATION':
      return {
        ...state,
        lastSpellCast: null
      };
    
    case 'TRIGGER_HIT_EFFECT':
      // Store hit effect data for GameBoard/AnimationManager to consume
      return {
        ...state,
        pendingHitEffect: {
          targetX: action.payload.targetX,
          targetY: action.payload.targetY,
          attackerX: action.payload.attackerX,
          attackerY: action.payload.attackerY,
          hitEffect: action.payload.hitEffect || 'pushback',
          timestamp: Date.now()
        }
      };
    
    case 'CLEAR_HIT_EFFECT':
      return {
        ...state,
        pendingHitEffect: null
      };
    
    // ========================================================================
    // CONCENTRATION TRACKING (Phase 4)
    // ========================================================================
    
    case 'START_CONCENTRATION': {
      const { characterId, spellName, spellId, duration } = action.payload;
      
      // If character is already concentrating, end the previous concentration
      const existingConcentration = state.concentratingCharacters?.[characterId];
      
      return {
        ...state,
        concentratingCharacters: {
          ...state.concentratingCharacters,
          [characterId]: {
            spellName,
            spellId,
            duration: duration || 'until broken',
            startedRound: state.rightPanel?.round || 1,
            startedTurn: state.currentTurnIndex
          }
        }
      };
    }
    
    case 'END_CONCENTRATION': {
      const { characterId, reason } = action.payload;
      const concentratingCharacters = { ...state.concentratingCharacters };
      const endedSpell = concentratingCharacters[characterId];
      delete concentratingCharacters[characterId];
      
      return {
        ...state,
        concentratingCharacters,
        combatLog: endedSpell ? [
          ...state.combatLog,
          {
            type: 'concentration_ended',
            characterId,
            spellName: endedSpell.spellName,
            reason: reason || 'ended',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ] : state.combatLog
      };
    }
    
    case 'CHECK_CONCENTRATION': {
      // Called when character takes damage - they must make a CON save
      const { characterId, damage, dc } = action.payload;
      const concentration = state.concentratingCharacters?.[characterId];
      
      if (!concentration) return state;
      
      // DC is higher of 10 or half damage taken
      const concentrationDC = dc || Math.max(10, Math.floor(damage / 2));
      
      return {
        ...state,
        pendingConcentrationCheck: {
          characterId,
          spellName: concentration.spellName,
          damage,
          dc: concentrationDC,
          timestamp: Date.now()
        }
      };
    }
    
    case 'RESOLVE_CONCENTRATION_CHECK': {
      const { characterId, success } = action.payload;
      
      if (success) {
        // Concentration maintained
        return {
          ...state,
          pendingConcentrationCheck: null
        };
      }
      
      // Concentration broken
      const concentratingCharacters = { ...state.concentratingCharacters };
      const brokenSpell = concentratingCharacters[characterId];
      delete concentratingCharacters[characterId];
      
      return {
        ...state,
        concentratingCharacters,
        pendingConcentrationCheck: null,
        combatLog: brokenSpell ? [
          ...state.combatLog,
          {
            type: 'concentration_broken',
            characterId,
            spellName: brokenSpell.spellName,
            reason: 'failed save',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ] : state.combatLog
      };
    }
    
    case 'SET_HOVERED_TARGET':
      // Update the currently hovered target for visual highlighting
      return {
        ...state,
        targetingMode: {
          ...state.targetingMode,
          hoveredTargetId: action.payload
        }
      };
    
    case 'UPDATE_VALID_TARGETS':
      // Update the list of valid targets within range
      return {
        ...state,
        targetingMode: {
          ...state.targetingMode,
          validTargets: action.payload || []
        }
      };
    
    case 'SET_INTERACTION_MODE':
      return {
        ...state,
        interactionMode: {
          active: action.payload.active,
          characterId: action.payload.characterId,
          range: action.payload.range
        }
      };
    
    case 'UPDATE_EXPLORED_CELLS':
      return {
        ...state,
        exploredCells: action.payload
      };
    
    case 'CLEAR_EXPLORED_CELLS':
      return {
        ...state,
        exploredCells: new Set()
      };
    
    case 'TOGGLE_DOOR':
      const doorId = action.payload;
      const updatedWalls = state.mapWalls.map(wall => {
        if (wall._id === doorId && (wall.door === 1 || wall.door === 2)) {
          return {
            ...wall,
            ds: wall.ds === 0 ? 1 : 0
          };
        }
        return wall;
      });
      
      const updatedDoors = state.doors.map(door => {
        if (door._id === doorId) {
          return {
            ...door,
            ds: door.ds === 0 ? 1 : 0
          };
        }
        return door;
      });
      
      return {
        ...state,
        mapWalls: updatedWalls,
        doors: updatedDoors
      };
    
    case 'UPDATE_FOW':
      return {
        ...state,
        visibleCells: action.payload.visibleCells,
        visionPolygons: action.payload.visionPolygons
      };
    
    case 'SET_VISION_SYSTEM':
      return {
        ...state,
        visionSystem: action.payload,
        settings: { ...state.settings, visionSystem: action.payload }
      };
    
    case 'SET_MAP':
      // Handle both string mapId and object {mapPath, isVideo, gridSize} payloads
      if (typeof action.payload === 'object' && action.payload.mapPath) {
        // Direct map path mode (used by Gauntlet/Tutorial)
        return { 
          ...state, 
          selectedMap: action.payload.mapPath,
          currentMapConfig: action.payload // Store full config for video maps
        };
      }
      return { ...state, selectedMap: action.payload };
    
    case 'UPDATE_GRID_CONFIGURATION':
      const updatedConfig = {
        ...state.gridConfiguration,
        ...action.payload
      };
      
      // Check if we're in free grid mode - in this mode, state.gridSize is the USER's base input
      // and should NOT be synced with the rendered gridCellSize (which is scaled)
      const isFreeGridMode = state.settings?.physicalGridSize === 'freegrid';
      
      // Sync root-level gridSize with gridConfiguration.gridCellSize for backwards compatibility
      // BUT NOT in free grid mode, where gridSize is the user's base input
      const updatedGridSize = (!isFreeGridMode && action.payload.gridCellSize !== undefined)
        ? action.payload.gridCellSize 
        : state.gridSize;
      
      // Sync root-level grid offsets with gridConfiguration for backwards compatibility
      const updatedGridOffsetX = action.payload.gridOffsetX !== undefined
        ? action.payload.gridOffsetX
        : state.gridOffsetX;
      const updatedGridOffsetY = action.payload.gridOffsetY !== undefined
        ? action.payload.gridOffsetY
        : state.gridOffsetY;
      
      // Always recalculate sight blocking grid if grid configuration changes, even if only offsets change
      let recalculatedSightBlockingGrid = state.sightBlockingGrid;
      const gridDimensionsChanged =
        action.payload.gridColumns !== undefined ||
        action.payload.gridRows !== undefined ||
        action.payload.gridOffsetX !== undefined ||
        action.payload.gridOffsetY !== undefined;

      if (gridDimensionsChanged && state.mapWalls && state.mapDataDimensions) {
        recalculatedSightBlockingGrid = new Map();
        const gridMaxX = (action.payload.gridColumns || state.gridConfiguration.gridColumns) - 1;
        const gridMaxY = (action.payload.gridRows || state.gridConfiguration.gridRows) - 1;
        
        // Initialize all cells as not blocked
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            recalculatedSightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        // Mark cells occupied by sight-blocking walls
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
            
            // Convert wall coordinates to grid cells
            const adjustedX0 = x0 - paddingOffsetX;
            const adjustedY0 = y0 - paddingOffsetY;
            const adjustedX1 = x1 - paddingOffsetX;
            const adjustedY1 = y1 - paddingOffsetY;
            
            const relativeX0 = adjustedX0 - wallExtents.minX;
            const relativeY0 = adjustedY0 - wallExtents.minY;
            const relativeX1 = adjustedX1 - wallExtents.minX;
            const relativeY1 = adjustedY1 - wallExtents.minY;
            
            const gridX0 = Math.floor((relativeX0 / wallWidth) * updatedConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * updatedConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * updatedConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * updatedConfig.gridRows);
            
            // Use Bresenham's line algorithm to mark all cells along the wall
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < updatedConfig.gridColumns && y >= 0 && y < updatedConfig.gridRows) {
                recalculatedSightBlockingGrid.set(`${x},${y}`, true);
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
      
      return {
        ...state,
        gridConfiguration: updatedConfig,
        gridSize: updatedGridSize,
        gridOffsetX: updatedGridOffsetX,
        gridOffsetY: updatedGridOffsetY,
        sightBlockingGrid: recalculatedSightBlockingGrid,
        // Update mapDimensions to match new grid dimensions for pathfinding bounds
        mapDimensions: { 
          width: updatedConfig.gridColumns || state.mapDimensions?.width, 
          height: updatedConfig.gridRows || state.mapDimensions?.height 
        }
      };
    
    case 'LOAD_CUSTOM_JSON_WALLS':
      // Load custom JSON wall data (similar to LOAD_MAP_DATA but for custom JSON files)
      const customJsonData = action.payload;
      const customSightBlockingGrid = new Map();
      
      // Calculate grid configuration from custom JSON data
      const customDimensions = customJsonData.dimensions;
      
      // Use existing grid config or calculate from custom data
      let customGridConfig = { ...state.gridConfiguration };
      if (customDimensions) {
        const gridSize = state.gridSize || customDimensions.gridSize || 55;
        
        let mapPixelWidth = customDimensions.width || 1920;
        let mapPixelHeight = customDimensions.height || 1080;
        
        const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
        let calculatedCols, calculatedRows;
        
        if (isFreeGrid) {
          calculatedCols = Math.floor(window.innerWidth / gridSize);
          calculatedRows = Math.floor(window.innerHeight / gridSize);
        } else {
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          const mapAspect = mapPixelWidth / mapPixelHeight;
          const canvasAspect = canvasWidth / canvasHeight;
          
          let renderedMapWidth, renderedMapHeight;
          if (canvasAspect > mapAspect) {
            renderedMapHeight = canvasHeight;
            renderedMapWidth = canvasHeight * mapAspect;
          } else {
            renderedMapWidth = canvasWidth;
            renderedMapHeight = canvasWidth / mapAspect;
          }
          
          calculatedCols = Math.round(renderedMapWidth / gridSize);
          calculatedRows = Math.round(renderedMapHeight / gridSize);
        }
        
        customGridConfig = {
          ...customGridConfig,
          gridColumns: calculatedCols,
          gridRows: calculatedRows,
          mapPixelWidth,
          mapPixelHeight,
          mapGridSize: gridSize,
          gridCellSize: gridSize,
          gridMode: 'auto'
        };
      }
      
      // Calculate sight blocking grid for custom walls
      if (customJsonData.walls && customJsonData.walls.length > 0) {
        const gridMaxX = customGridConfig.gridColumns - 1;
        const gridMaxY = customGridConfig.gridRows - 1;
        
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            customSightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        const sightBlockingWalls = customJsonData.walls.filter(wallBlocksSight);
        
        if (customDimensions && customDimensions.background) {
          const backgroundOffsetX = customDimensions.background.offsetX || 0;
          const backgroundOffsetY = customDimensions.background.offsetY || 0;
          
          sightBlockingWalls.forEach(wall => {
            if (!wall.c || wall.c.length !== 4) return;
            
            const [x0, y0, x1, y1] = wall.c;
            
            // Simple coordinate mapping
            const gridX0 = Math.floor((x0 / customDimensions.width) * customGridConfig.gridColumns);
            const gridY0 = Math.floor((y0 / customDimensions.height) * customGridConfig.gridRows);
            const gridX1 = Math.floor((x1 / customDimensions.width) * customGridConfig.gridColumns);
            const gridY1 = Math.floor((y1 / customDimensions.height) * customGridConfig.gridRows);
            
            // Use Bresenham's line algorithm to mark cells
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < customGridConfig.gridColumns && y >= 0 && y < customGridConfig.gridRows) {
                customSightBlockingGrid.set(`${x},${y}`, true);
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
      
      return {
        ...state,
        mapWalls: customJsonData.walls || [],
        doors: customJsonData.doors || [],
        mapDataDimensions: customDimensions || null,
        sightBlockingGrid: customSightBlockingGrid,
        mapDataLoaded: true,
        gridConfiguration: customGridConfig,
        mapDimensions: { width: customGridConfig.gridColumns, height: customGridConfig.gridRows }
      };
    
    case 'LOAD_MAP_DATA':
      const sightBlockingGrid = new Map();
      
      // Calculate grid configuration from map data
      const mapData = action.payload;
      const dimensions = mapData.dimensions;
      
      // Calculate dynamic grid dimensions based on canvas size, not map data
      let newGridConfig = { ...state.gridConfiguration };
      if (dimensions) {
        // Use the grid size from map data or default
        const gridSize = state.gridSize || dimensions.gridSize || 55;
        
        // Store the original map dimensions for coordinate transformations
        let mapPixelWidth = dimensions.width || 1920;
        let mapPixelHeight = dimensions.height || 1080;
        
        // If walls extend beyond base dimensions, use wall extents for transformations
        if (dimensions.wallExtents) {
          const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
          const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;
          mapPixelWidth = Math.max(mapPixelWidth, wallWidth);
          mapPixelHeight = Math.max(mapPixelHeight, wallHeight);
        }
        
        // Calculate grid dimensions based on mode
        const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
        let calculatedCols, calculatedRows;
        
        if (isFreeGrid) {
          // Free Grid mode: Use canvas/window size
          calculatedCols = Math.floor(window.innerWidth / gridSize);
          calculatedRows = Math.floor(window.innerHeight / gridSize);
        } else {
          // Calculate grid based on how the map will be rendered on canvas
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          const mapAspect = mapPixelWidth / mapPixelHeight;
          const canvasAspect = canvasWidth / canvasHeight;
          
          // Calculate the actual rendered size of the map (object-fit: contain behavior)
          let renderedMapWidth, renderedMapHeight;
          if (canvasAspect > mapAspect) {
            renderedMapHeight = canvasHeight;
            renderedMapWidth = canvasHeight * mapAspect;
          } else {
            renderedMapWidth = canvasWidth;
            renderedMapHeight = canvasWidth / mapAspect;
          }
          
          // Calculate grid dimensions based on the rendered map size and grid cell size
          calculatedCols = Math.round(renderedMapWidth / gridSize);
          calculatedRows = Math.round(renderedMapHeight / gridSize);
        }
        
        newGridConfig = {
          ...newGridConfig,
          gridColumns: calculatedCols,
          gridRows: calculatedRows,
          mapPixelWidth,
          mapPixelHeight,
          mapGridSize: gridSize,
          gridCellSize: gridSize,
          gridMode: 'auto'
        };
      }
      
      // Calculate sight blocking grid if we have walls
      if (mapData.walls && mapData.walls.length > 0) {
        const gridMaxX = newGridConfig.gridColumns - 1;
        const gridMaxY = newGridConfig.gridRows - 1;
        
        // Initialize all cells as not blocked
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            sightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        // Mark cells occupied by sight-blocking walls
        const sightBlockingWalls = action.payload.walls.filter(wallBlocksSight);
        
        if (dimensions && dimensions.wallExtents) {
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
            
            const gridX0 = Math.floor((relativeX0 / wallWidth) * newGridConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * newGridConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * newGridConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * newGridConfig.gridRows);
            
            // Use Bresenham's line algorithm to mark all cells along the wall
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < newGridConfig.gridColumns && y >= 0 && y < newGridConfig.gridRows) {
                sightBlockingGrid.set(`${x},${y}`, true);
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
      
      return {
        ...state,
        mapWalls: mapData.walls || [],
        doors: mapData.doors || [],
        mapDataDimensions: dimensions || null,
        sightBlockingGrid: sightBlockingGrid,
        mapDataLoaded: true,
        gridConfiguration: newGridConfig,
        // Sync root-level properties with gridConfiguration for backwards compatibility
        gridSize: newGridConfig.gridCellSize || state.gridSize,
        gridOffsetX: newGridConfig.gridOffsetX || state.gridOffsetX,
        gridOffsetY: newGridConfig.gridOffsetY || state.gridOffsetY,
        mapDimensions: { width: newGridConfig.gridColumns, height: newGridConfig.gridRows },
        // Add coordinate transformation helper functions to state
        mapPixelToGridCell: (mapX, mapY) => {
          if (!dimensions.wallExtents) {
            return {
              gridX: (mapX / newGridConfig.mapPixelWidth) * newGridConfig.gridColumns,
              gridY: (mapY / newGridConfig.mapPixelHeight) * newGridConfig.gridRows
            };
          }

          const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
          const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;
          const relativeX = mapX - dimensions.wallExtents.minX;
          const relativeY = mapY - dimensions.wallExtents.minY;

          const gridX = (relativeX / wallWidth) * newGridConfig.gridColumns;
          const gridY = (relativeY / wallHeight) * newGridConfig.gridRows;

          return { gridX, gridY };
        },

        gridCellToMapPixel: (gridX, gridY) => {
          if (!dimensions.wallExtents) {
            return {
              mapX: (gridX / newGridConfig.gridColumns) * newGridConfig.mapPixelWidth,
              mapY: (gridY / newGridConfig.gridRows) * newGridConfig.mapPixelHeight
            };
          }

          const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
          const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;

          const relativeX = (gridX / newGridConfig.gridColumns) * wallWidth;
          const relativeY = (gridY / newGridConfig.gridRows) * wallHeight;

          const mapX = relativeX + dimensions.wallExtents.minX;
          const mapY = relativeY + dimensions.wallExtents.minY;

          return { mapX, mapY };
        },

        gridCellToCanvasPixel: (gridX, gridY) => {
          return {
            canvasX: state.gridOffsetX + gridX * state.gridSize,
            canvasY: state.gridOffsetY + gridY * state.gridSize
          };
        },

        canvasPixelToGridCell: (canvasX, canvasY) => {
          return {
            gridX: (canvasX - state.gridOffsetX) / state.gridSize,
            gridY: (canvasY - state.gridOffsetY) / state.gridSize
          };
        },

        mapPixelToCanvasPixel: (mapX, mapY) => {
          const gridSpace = (mapX, mapY) => {
            if (!dimensions.wallExtents) {
              return {
                gridX: (mapX / newGridConfig.mapPixelWidth) * newGridConfig.gridColumns,
                gridY: (mapY / newGridConfig.mapPixelHeight) * newGridConfig.gridRows
              };
            }

            const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
            const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;

            const relativeX = mapX - dimensions.wallExtents.minX;
            const relativeY = mapY - dimensions.wallExtents.minY;

            const gridX = (relativeX / wallWidth) * newGridConfig.gridColumns;
            const gridY = (relativeY / wallHeight) * newGridConfig.gridRows;

            return { gridX, gridY };
          };
          
          const gridSpaceResult = gridSpace(mapX, mapY);
          return {
            canvasX: state.gridOffsetX + gridSpaceResult.gridX * state.gridSize,
            canvasY: state.gridOffsetY + gridSpaceResult.gridY * state.gridSize
          };
        }
      };
    
    // ========================================================================
    // CROWD FAVOR ACTIONS
    // ========================================================================
    
    case 'INITIALIZE_CROWD_FAVOR':
      // Initialize crowd favor for a character at combat start
      const { characterId: initCharId, character: initChar } = action.payload;
      const initialFavor = initializeCrowdFavor(initChar, state.gauntletState);
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [initCharId]: initialFavor
        }
      };
    
    case 'UPDATE_CROWD_FAVOR':
      // Update crowd favor for a character
      const { characterId: favorCharId, change: favorChange, reason: favorReason, source: favorSource } = action.payload;
      const currentFavorState = state.crowdFavor[favorCharId] || { current: 25, starting: 25, history: [], combatStats: {} };
      const newFavorValue = Math.max(0, Math.min(100, currentFavorState.current + favorChange));
      const currentRound = state.rightPanel?.round || 1;
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [favorCharId]: {
            ...currentFavorState,
            current: newFavorValue,
            history: [
              ...currentFavorState.history,
              createFavorHistoryEntry(currentRound, favorChange, favorReason, favorSource)
            ]
          }
        }
      };
    
    case 'UPDATE_CROWD_FAVOR_COMBAT_STATS':
      // Update combat stats for crowd favor tracking
      const { characterId: statsCharId, stat: statName, value: statValue } = action.payload;
      const charFavorState = state.crowdFavor[statsCharId] || { current: 25, starting: 25, history: [], combatStats: {} };
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [statsCharId]: {
            ...charFavorState,
            combatStats: {
              ...charFavorState.combatStats,
              [statName]: (charFavorState.combatStats[statName] || 0) + (statValue || 1)
            }
          }
        }
      };
    
    case 'PROCESS_COMBAT_EVENT_FAVOR':
      // Process a combat event and update crowd favor accordingly
      const { characterId: eventCharId, eventType, eventData } = action.payload;
      const eventFavorState = state.crowdFavor[eventCharId];
      if (!eventFavorState) return state;
      
      const favorUpdate = updateFavorFromCombatEvent(eventFavorState.current, eventType, eventData);
      const eventRound = state.rightPanel?.round || 1;
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [eventCharId]: {
            ...eventFavorState,
            current: favorUpdate.newFavor,
            history: [
              ...eventFavorState.history,
              createFavorHistoryEntry(eventRound, favorUpdate.change, favorUpdate.description, 'combat_event')
            ]
          }
        }
      };
    
    // ========================================================================
    // COMBAT LOG ACTIONS
    // ========================================================================
    
    case 'ADD_COMBAT_LOG_ENTRY':
      // Add an entry to the combat log (used for showboat context)
      return {
        ...state,
        combatLog: [
          ...state.combatLog,
          {
            ...action.payload,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_COMBAT_LOG':
      return {
        ...state,
        combatLog: []
      };
    
    // ========================================================================
    // TURN STATE ACTIONS
    // ========================================================================
    
    case 'UPDATE_TURN_STATE':
      // Update the action economy for the current turn
      return {
        ...state,
        turnState: {
          ...state.turnState,
          ...action.payload
        }
      };
    
    case 'RESET_TURN_STATE':
      // Reset turn state for a new turn
      const resetCharId = action.payload?.characterId;
      const resetChar = resetCharId 
        ? (state.characters.find(c => c.id === resetCharId) || 
           state.enemies.find(e => e.id === resetCharId) ||
           state.turnOrder.find(t => t.id === resetCharId))
        : null;
      const movementMax = resetChar?.speed || resetChar?.stats?.speed || 30;
      
      return {
        ...state,
        turnState: {
          characterId: resetCharId,
          actionUsed: false,
          bonusActionUsed: false,
          reactionUsed: false,
          movementUsed: 0,
          movementMax: movementMax,
          freeObjectInteraction: false
        }
      };
    
    case 'USE_ACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          actionUsed: true
        }
      };
    
    case 'USE_BONUS_ACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        }
      };
    
    case 'USE_REACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        }
      };
    
    case 'USE_MOVEMENT':
      const movementAmount = action.payload?.amount || 5;
      return {
        ...state,
        turnState: {
          ...state.turnState,
          movementUsed: state.turnState.movementUsed + movementAmount
        }
      };
    
    case 'USE_FREE_OBJECT_INTERACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          freeObjectInteraction: true
        }
      };
    
    // ========================================================================
    // READY ACTION STATE
    // ========================================================================
    
    case 'SET_READY_ACTION':
      // Store a readied action for a character
      const { characterId: readyCharId, readiedAt, trigger } = action.payload;
      return {
        ...state,
        readiedActions: {
          ...state.readiedActions,
          [readyCharId]: {
            readiedAt,
            trigger,
            // The actual action to take when trigger occurs
            action: action.payload.action || null,
            // Track if the readied action has been used
            used: false
          }
        }
      };
    
    case 'TRIGGER_READY_ACTION':
      // Fire a readied action when its trigger condition is met
      const { characterId: triggerCharId } = action.payload;
      const readiedAction = state.readiedActions?.[triggerCharId];
      
      if (!readiedAction || readiedAction.used) {
        return state;
      }
      
      // Mark as used
      return {
        ...state,
        readiedActions: {
          ...state.readiedActions,
          [triggerCharId]: {
            ...readiedAction,
            used: true
          }
        }
      };
    
    case 'CLEAR_READY_ACTION':
      // Clear a readied action (e.g., at start of character's next turn)
      const { characterId: clearReadyCharId } = action.payload;
      const updatedReadiedActions = { ...state.readiedActions };
      delete updatedReadiedActions[clearReadyCharId];
      
      return {
        ...state,
        readiedActions: updatedReadiedActions
      };
    
    case 'CLEAR_ALL_READY_ACTIONS':
      // Clear all readied actions (e.g., at end of combat)
      return {
        ...state,
        readiedActions: {}
      };
    
    // ========================================================================
    // HELP ACTION STATE
    // ========================================================================
    
    case 'APPLY_HELP_ADVANTAGE':
      // Grant advantage to an ally from the Help action
      const { targetId: helpTargetId, helperId, duration: helpDuration } = action.payload;
      return {
        ...state,
        helpAdvantage: {
          ...state.helpAdvantage,
          [helpTargetId]: {
            helperId,
            grantedAt: Date.now(),
            duration: helpDuration || 1, // Lasts until target's next attack or end of helper's next turn
            used: false
          }
        }
      };
    
    case 'CONSUME_HELP_ADVANTAGE':
      // Use up the help advantage (when target makes their attack)
      const { targetId: consumeTargetId } = action.payload;
      const updatedHelpAdvantage = { ...state.helpAdvantage };
      delete updatedHelpAdvantage[consumeTargetId];
      
      return {
        ...state,
        helpAdvantage: updatedHelpAdvantage
      };
    
    case 'CLEAR_EXPIRED_HELP':
      // Clear help advantages that have expired
      const helpCurrentRound = state.rightPanel?.round || 1;
      const filteredHelp = {};
      
      Object.entries(state.helpAdvantage || {}).forEach(([targetId, helpData]) => {
        // Keep if not used and not expired
        if (!helpData.used) {
          filteredHelp[targetId] = helpData;
        }
      });
      
      return {
        ...state,
        helpAdvantage: filteredHelp
      };
    
    // ========================================================================
    // SHOWBOAT ACTIONS
    // ========================================================================
    
    case 'OPEN_SHOWBOAT_PANEL':
      // Open the showboat panel and calculate available options
      const showboatCharId = action.payload?.characterId;
      const showboatChar = showboatCharId 
        ? (state.characters.find(c => c.id === showboatCharId) || 
           state.turnOrder.find(t => t.id === showboatCharId))
        : null;
      
      const combatContext = buildCombatContext(state, showboatCharId);
      const availableOptions = showboatChar 
        ? getAvailableShowboatOptions(showboatChar, combatContext)
        : [];
      
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          panelOpen: true,
          selectedOption: null,
          availableOptions,
          characterId: showboatCharId
        }
      };
    
    case 'CLOSE_SHOWBOAT_PANEL':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          panelOpen: false,
          selectedOption: null,
          pendingRoll: null
        }
      };
    
    case 'SELECT_SHOWBOAT_OPTION':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          selectedOption: action.payload
        }
      };
    
    case 'SET_SHOWBOAT_PENDING_ROLL':
      // Set up a pending showboat roll (before dice are rolled)
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          pendingRoll: {
            option: action.payload.option,
            characterId: action.payload.characterId
          }
        }
      };
    
    case 'RESOLVE_SHOWBOAT':
      // Resolve a showboat attempt after dice roll
      const { rollResult } = action.payload;
      const pendingRoll = state.showboatState.pendingRoll;
      
      if (!pendingRoll) return state;
      
      const { option: showboatOption, characterId: rollCharId } = pendingRoll;
      const rollChar = state.characters.find(c => c.id === rollCharId) || 
                       state.turnOrder.find(t => t.id === rollCharId);
      
      if (!rollChar || !showboatOption) return state;
      
      // Resolve the showboat
      const showboatResult = resolveShowboat(rollChar, showboatOption, rollResult);
      
      // Update crowd favor
      const charFavor = state.crowdFavor[rollCharId] || { current: 25, starting: 25, history: [], combatStats: {} };
      const newFavor = Math.max(0, Math.min(100, charFavor.current + showboatResult.favorChange));
      const resolveRound = state.rightPanel?.round || 1;
      
      // Determine action cost
      const usedBonusAction = showboatOption.actionCost === 'bonus';
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [rollCharId]: {
            ...charFavor,
            current: newFavor,
            history: [
              ...charFavor.history,
              createFavorHistoryEntry(
                resolveRound, 
                showboatResult.favorChange, 
                `${showboatOption.name} - ${showboatResult.success ? 'Success' : 'Failure'}`,
                'showboat'
              )
            ],
            combatStats: {
              ...charFavor.combatStats,
              showboatsAttempted: (charFavor.combatStats?.showboatsAttempted || 0) + 1,
              showboatsSucceeded: (charFavor.combatStats?.showboatsSucceeded || 0) + (showboatResult.success ? 1 : 0)
            }
          }
        },
        turnState: {
          ...state.turnState,
          bonusActionUsed: usedBonusAction ? true : state.turnState.bonusActionUsed,
          actionUsed: !usedBonusAction ? true : state.turnState.actionUsed
        },
        showboatState: {
          ...state.showboatState,
          panelOpen: false,
          selectedOption: null,
          pendingRoll: null,
          lastShowboatRound: resolveRound,
          lastResult: showboatResult
        }
      };
    
    case 'CLEAR_SHOWBOAT_RESULT':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          lastResult: null
        }
      };
    
    // ========================================================================
    // CROWD FAVOR POPUP ACTIONS
    // ========================================================================
    
    case 'SHOW_CROWD_FAVOR_POPUP':
      // Show a popup for crowd favor change
      return {
        ...state,
        crowdFavorPopup: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'CLEAR_CROWD_FAVOR_POPUP':
      return {
        ...state,
        crowdFavorPopup: null
      };
    
    case 'ADD_TO_FAVOR_POPUP_QUEUE':
      // Add a favor change to the popup queue
      const currentQueue = state.crowdFavorPopupQueue || [];
      return {
        ...state,
        crowdFavorPopupQueue: [
          ...currentQueue,
          {
            ...action.payload,
            timestamp: Date.now()
          }
        ]
      };
    
    case 'CLEAR_FAVOR_POPUP_QUEUE':
      return {
        ...state,
        crowdFavorPopupQueue: []
      };
    
    // ========================================================================
    // CONTESTED CHECK ACTIONS (Phase 3)
    // ========================================================================
    
    case 'START_CONTEST':
      // Start a contested check (opens modal/panel for defender choice if needed)
      return {
        ...state,
        contestState: {
          ...state.contestState,
          active: true,
          contestType: action.payload.contestType,
          initiatorId: action.payload.initiatorId,
          defenderId: action.payload.defenderId,
          awaitingDefenderChoice: action.payload.awaitingDefenderChoice || false,
          defenderSkillOptions: action.payload.defenderSkillOptions || [],
          pendingResult: null
        }
      };
    
    case 'SET_DEFENDER_SKILL_CHOICE':
      // Defender selects their skill for the contest (Athletics vs Acrobatics)
      return {
        ...state,
        contestState: {
          ...state.contestState,
          defenderSkillChoice: action.payload.skill,
          awaitingDefenderChoice: false
        }
      };
    
    case 'RESOLVE_CONTEST':
      // Resolve the contested check and apply results
      const { contestType: resolveContestType, initiatorId: contestInitId, defenderId: contestDefId, options: contestOptions } = action.payload;
      
      // Find the characters involved
      const contestInitiator = state.characters.find(c => c.id === contestInitId) ||
                               state.turnOrder.find(t => t.id === contestInitId) ||
                               state.enemies.find(e => e.id === contestInitId);
      const contestDefender = state.characters.find(c => c.id === contestDefId) ||
                              state.turnOrder.find(t => t.id === contestDefId) ||
                              state.enemies.find(e => e.id === contestDefId);
      
      if (!contestInitiator || !contestDefender) {
        return {
          ...state,
          contestState: {
            ...state.contestState,
            active: false,
            error: 'Could not find participants'
          }
        };
      }
      
      // Execute the appropriate contest
      let contestResult;
      switch (resolveContestType) {
        case CONTEST_TYPES.GRAPPLE:
          contestResult = attemptGrapple(contestInitiator, contestDefender, contestOptions);
          break;
        case CONTEST_TYPES.SHOVE:
          contestResult = attemptShove(contestInitiator, contestDefender, contestOptions?.shoveType || 'prone', contestOptions);
          break;
        default:
          contestResult = resolveContestedCheck(contestInitiator, contestDefender, resolveContestType, contestOptions);
      }
      
      // Apply conditions if successful
      let updatedCharactersContest = state.characters;
      let updatedEnemiesContest = state.enemies;
      
      if (contestResult.success && contestResult.condition) {
        // Add condition to defender
        const addCondition = (entity) => {
          if (entity.id !== contestDefId) return entity;
          const currentConditions = entity.conditions || [];
          if (currentConditions.includes(contestResult.condition)) return entity;
          return {
            ...entity,
            conditions: [...currentConditions, contestResult.condition],
            // Track grappler for grappled condition
            ...(contestResult.condition === 'grappled' ? { grappledBy: contestInitId } : {}),
            // Handle speed reduction for grappled
            ...(contestResult.condition === 'grappled' ? { speedModifier: 0 } : {})
          };
        };
        
        updatedCharactersContest = state.characters.map(addCondition);
        updatedEnemiesContest = state.enemies.map(addCondition);
      }
      
      return {
        ...state,
        characters: updatedCharactersContest,
        enemies: updatedEnemiesContest,
        contestState: {
          ...state.contestState,
          active: false,
          pendingResult: contestResult,
          lastResult: contestResult
        },
        // Add to combat log
        combatLog: [
          ...state.combatLog,
          {
            type: 'contest',
            contestType: resolveContestType,
            initiator: contestInitiator.name || contestInitiator.role,
            defender: contestDefender.name || contestDefender.role,
            result: contestResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'RESOLVE_GRAPPLE_ESCAPE':
      // Handle grapple escape attempts
      const { grappledId, grapplerId, escapeOptions } = action.payload;
      
      const grappledChar = state.characters.find(c => c.id === grappledId) ||
                           state.enemies.find(e => e.id === grappledId);
      const grapplerChar = state.characters.find(c => c.id === grapplerId) ||
                           state.enemies.find(e => e.id === grapplerId);
      
      if (!grappledChar || !grapplerChar) {
        return state;
      }
      
      const escapeResult = attemptEscapeGrapple(grappledChar, grapplerChar, escapeOptions);
      
      // Remove grappled condition if escaped
      let updatedCharsEscape = state.characters;
      let updatedEnemiesEscape = state.enemies;
      
      if (escapeResult.escaped) {
        const removeGrapple = (entity) => {
          if (entity.id !== grappledId) return entity;
          const newConditions = (entity.conditions || []).filter(c => c !== 'grappled');
          return {
            ...entity,
            conditions: newConditions,
            grappledBy: null,
            speedModifier: undefined
          };
        };
        
        updatedCharsEscape = state.characters.map(removeGrapple);
        updatedEnemiesEscape = state.enemies.map(removeGrapple);
      }
      
      return {
        ...state,
        characters: updatedCharsEscape,
        enemies: updatedEnemiesEscape,
        contestState: {
          ...state.contestState,
          lastResult: escapeResult
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'escape_grapple',
            escapee: grappledChar.name || grappledChar.role,
            grappler: grapplerChar.name || grapplerChar.role,
            result: escapeResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_CONTEST_RESULT':
      return {
        ...state,
        contestState: {
          ...state.contestState,
          pendingResult: null,
          lastResult: null
        }
      };
    
    // ========================================================================
    // SAVING THROW ACTIONS (Phase 3)
    // ========================================================================
    
    case 'RESOLVE_SAVING_THROW':
      const { characterId: saveCharId, ability: saveAbility, dc: saveDC, options: saveOptions } = action.payload;
      
      const saveChar = state.characters.find(c => c.id === saveCharId) ||
                       state.turnOrder.find(t => t.id === saveCharId) ||
                       state.enemies.find(e => e.id === saveCharId);
      
      if (!saveChar) {
        return state;
      }
      
      const saveResult = resolveSavingThrow(saveChar, saveAbility, saveDC, saveOptions);
      
      return {
        ...state,
        savingThrowState: {
          lastResult: saveResult,
          characterId: saveCharId,
          ability: saveAbility,
          dc: saveDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'saving_throw',
            character: saveChar.name || saveChar.role,
            ability: saveAbility,
            dc: saveDC,
            result: saveResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_SAVING_THROW_RESULT':
      return {
        ...state,
        savingThrowState: {
          ...state.savingThrowState,
          lastResult: null
        }
      };
    
    // ========================================================================
    // SKILL CHECK ACTIONS (Phase 3)
    // ========================================================================
    
    case 'RESOLVE_SKILL_CHECK':
      const { characterId: skillCharId, skill: skillName, dc: skillDC, options: skillOptions } = action.payload;
      
      const skillChar = state.characters.find(c => c.id === skillCharId) ||
                        state.turnOrder.find(t => t.id === skillCharId) ||
                        state.enemies.find(e => e.id === skillCharId);
      
      if (!skillChar) {
        return state;
      }
      
      const skillResult = resolveSkillCheck(skillChar, skillName, skillDC, skillOptions);
      
      return {
        ...state,
        skillCheckState: {
          lastResult: skillResult,
          characterId: skillCharId,
          skill: skillName,
          dc: skillDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'skill_check',
            character: skillChar.name || skillChar.role,
            skill: skillName,
            dc: skillDC,
            result: skillResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'RESOLVE_ABILITY_CHECK':
      const { characterId: abilityCharId, ability: abilityName, dc: abilityDC, options: abilityOptions } = action.payload;
      
      const abilityChar = state.characters.find(c => c.id === abilityCharId) ||
                          state.turnOrder.find(t => t.id === abilityCharId) ||
                          state.enemies.find(e => e.id === abilityCharId);
      
      if (!abilityChar) {
        return state;
      }
      
      const abilityResult = resolveAbilityCheck(abilityChar, abilityName, abilityDC, abilityOptions);
      
      return {
        ...state,
        abilityCheckState: {
          lastResult: abilityResult,
          characterId: abilityCharId,
          ability: abilityName,
          dc: abilityDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'ability_check',
            character: abilityChar.name || abilityChar.role,
            ability: abilityName,
            dc: abilityDC,
            result: abilityResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    // ========================================================================
    // CONDITION MANAGEMENT (Phase 3)
    // ========================================================================
    
    case 'ADD_CONDITION':
      const { entityId: condEntityId, condition: conditionToAdd, source: condSource, duration: condDuration } = action.payload;
      
      const addConditionToEntity = (entity) => {
        if (entity.id !== condEntityId) return entity;
        const currentConditions = entity.conditions || [];
        if (currentConditions.includes(conditionToAdd)) return entity;
        return {
          ...entity,
          conditions: [...currentConditions, conditionToAdd],
          conditionSources: {
            ...(entity.conditionSources || {}),
            [conditionToAdd]: { source: condSource, duration: condDuration, appliedRound: state.rightPanel?.round || 1 }
          }
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(addConditionToEntity),
        enemies: state.enemies.map(addConditionToEntity)
      };
    
    case 'REMOVE_CONDITION':
      const { entityId: removeCondEntityId, condition: conditionToRemove } = action.payload;
      
      const removeConditionFromEntity = (entity) => {
        if (entity.id !== removeCondEntityId) return entity;
        const newConditions = (entity.conditions || []).filter(c => c !== conditionToRemove);
        const newSources = { ...(entity.conditionSources || {}) };
        delete newSources[conditionToRemove];
        return {
          ...entity,
          conditions: newConditions,
          conditionSources: newSources,
          // Clear grapple-specific state
          ...(conditionToRemove === 'grappled' ? { grappledBy: null, speedModifier: undefined } : {})
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(removeConditionFromEntity),
        enemies: state.enemies.map(removeConditionFromEntity)
      };
    
    case 'CLEAR_ALL_CONDITIONS':
      const { entityId: clearCondEntityId } = action.payload;
      
      const clearConditionsFromEntity = (entity) => {
        if (entity.id !== clearCondEntityId) return entity;
        return {
          ...entity,
          conditions: [],
          conditionSources: {},
          grappledBy: null,
          speedModifier: undefined
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(clearConditionsFromEntity),
        enemies: state.enemies.map(clearConditionsFromEntity)
      };
    
    // ========================================================================
    // CLASS FEATURE ACTIONS (Phase 7)
    // ========================================================================
    
    // ========================================================================
    // FLOOR ITEM ACTIONS (Item Pickup System)
    // ========================================================================
    
    case 'DROP_FLOOR_ITEM':
      // Drop an item on the floor at a specific grid position
      const { item: dropItem, gridX: dropX, gridY: dropY, droppedBy } = action.payload;
      return {
        ...state,
        floorItems: [
          ...state.floorItems,
          {
            id: `floor-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: dropItem.name,
            icon: dropItem.icon || '📦',
            gridX: dropX,
            gridY: dropY,
            data: dropItem,
            droppedBy: droppedBy || null,
            timestamp: Date.now()
          }
        ]
      };
    
    case 'PICKUP_FLOOR_ITEM':
      // Pick up an item from the floor and add to character inventory
      const { itemId: pickupItemId, characterId: pickupCharId } = action.payload;
      const pickedUpItem = state.floorItems.find(item => item.id === pickupItemId);
      
      if (!pickedUpItem) {
        console.warn('[Floor Items] Item not found:', pickupItemId);
        return state;
      }
      
      // Add item to character's inventory
      const updateCharInventory = (entity) => {
        if (entity.id !== pickupCharId) return entity;
        const currentInventory = entity.inventory?.items || entity.items || [];
        return {
          ...entity,
          inventory: {
            ...entity.inventory,
            items: [...currentInventory, pickedUpItem.data]
          },
          items: [...(entity.items || []), pickedUpItem.data]
        };
      };
      
      return {
        ...state,
        floorItems: state.floorItems.filter(item => item.id !== pickupItemId),
        characters: state.characters.map(updateCharInventory),
        // Show result popup
        actionResultPopup: {
          actorName: state.characters.find(c => c.id === pickupCharId)?.name || 'Character',
          actionName: 'Pick Up',
          actionIcon: '✋',
          result: `Picked up ${pickedUpItem.name}!`,
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    
    case 'REMOVE_FLOOR_ITEM':
      // Remove an item from the floor without adding to inventory
      const { itemId: removeItemId } = action.payload;
      return {
        ...state,
        floorItems: state.floorItems.filter(item => item.id !== removeItemId)
      };
    
    case 'CLEAR_FLOOR_ITEMS':
      // Clear all floor items
      return {
        ...state,
        floorItems: []
      };
    
    case 'CLEAR_FLOOR_ITEMS_AT_POSITION':
      // Clear floor items at a specific position
      const { gridX: clearX, gridY: clearY } = action.payload;
      return {
        ...state,
        floorItems: state.floorItems.filter(item => 
          item.gridX !== clearX || item.gridY !== clearY
        )
      };
    
    case 'UPDATE_CHARACTER_INVENTORY':
      // Add an item to a character's inventory in the characters array
      // This is used by gauntlet mode where HUD reads from state.characters
      const { characterId: invCharId, item: invItem } = action.payload;
      
      const updateCharacterWithItem = (entity) => {
        if (entity.id !== invCharId) return entity;
        
        // Get current inventory items from various possible locations
        const currentItems = entity.inventory?.items || entity.items || [];
        
        return {
          ...entity,
          inventory: {
            ...(entity.inventory || {}),
            items: [...currentItems, invItem]
          },
          // Also update top-level items array if it exists
          items: [...(entity.items || []), invItem]
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(updateCharacterWithItem),
        // Also update turnOrder if the character is in it
        turnOrder: state.turnOrder.map(entry => {
          if (entry.id === invCharId) {
            return updateCharacterWithItem(entry);
          }
          return entry;
        })
      };
    
    // ========================================================================
    // CLASS FEATURE ACTIONS (Phase 7)
    // ========================================================================
    
    case 'USE_CHARACTER_FEATURE': {
      const { characterId, featureId, featureName, featureData } = action.payload;

      // Find the character
      const featureCharacter = state.characters.find(c => c.id === characterId) ||
                               state.turnOrder.find(t => t.id === characterId);

      if (!featureCharacter) {
        console.warn('[Combat] USE_CHARACTER_FEATURE: Character not found:', characterId);
        return state;
      }

      // Find the feature on the character
      const feature = featureCharacter.features?.find(f =>
        f.id === featureId || f.name === featureName
      );

      if (!feature) {
        console.warn('[Combat] USE_CHARACTER_FEATURE: Feature not found:', featureName);
        // Still allow activation for features without explicit data
      }

      // Check if feature has uses and if any remain
      if (feature?.uses && feature.uses.current <= 0) {
        return state;
      }

      // Get effect configuration from featureData if available
      const effectConfig = featureData?.effectConfig || null;
      const effectType = featureData?.effectType || 'utility';

      // Initialize result tracking
      let updatedCharacters = state.characters;
      let resultPopupData = null;
      let usedAction = false;
      let usedBonusAction = false;
      let usedReaction = false;

      // Decrement feature uses
      const decrementFeatureUses = (entity) => {
        if (entity.id !== characterId) return entity;
        return {
          ...entity,
          features: entity.features?.map(f => {
            if ((f.id === featureId || f.name === featureName) && f.uses) {
              return {
                ...f,
                uses: {
                  ...f.uses,
                  current: Math.max(0, f.uses.current - 1)
                }
              };
            }
            return f;
          })
        };
      };

      // Apply condition to entity
      const applyConditionToEntity = (entity, condition, duration, source) => {
        const currentConditions = entity.conditions || [];
        if (currentConditions.includes(condition)) return entity;
        return {
          ...entity,
          conditions: [...currentConditions, condition],
          conditionSources: {
            ...(entity.conditionSources || {}),
            [condition]: { source, duration, appliedRound: state.rightPanel?.round || 1 }
          }
        };
      };

      // Handle different effect types
      switch (effectType) {
        case 'self_buff':
        case 'toggle': {
          const condition = effectConfig?.condition;
          const duration = effectConfig?.duration || 1;

          if (condition) {
            updatedCharacters = state.characters.map(c => {
              if (c.id === characterId) {
                return applyConditionToEntity(
                  decrementFeatureUses(c),
                  condition,
                  duration,
                  featureName
                );
              }
              return c;
            });
          } else {
            updatedCharacters = state.characters.map(decrementFeatureUses);
          }

          resultPopupData = {
            actorName: featureCharacter.name || 'Character',
            actionName: featureName,
            actionIcon: featureData?.icon || '⭐',
            result: condition ? `${condition.charAt(0).toUpperCase() + condition.slice(1)}!` : 'Activated!',
            isSuccess: true
          };
          usedAction = featureData?.actionType === 'action';
          usedBonusAction = featureData?.actionType === 'bonus';
          break;
        }

        case 'heal_self': {
          const healingConfig = effectConfig?.healing;
          let healAmount = 0;

          if (healingConfig?.dice) {
            const diceMatch = healingConfig.dice.match(/(\d+)d(\d+)/i);
            if (diceMatch) {
              const numDice = parseInt(diceMatch[1]);
              const dieSize = parseInt(diceMatch[2]);
              for (let i = 0; i < numDice; i++) {
                healAmount += Math.floor(Math.random() * dieSize) + 1;
              }
            }
            if (healingConfig.addLevel) {
              healAmount += featureCharacter.level || 1;
            }
          }

          updatedCharacters = state.characters.map(c => {
            if (c.id === characterId) {
              const updatedC = decrementFeatureUses(c);
              const currentHP = updatedC.hitPoints?.current || updatedC.hp || 0;
              const maxHP = updatedC.hitPoints?.max || updatedC.maxHp || 1;
              const newHP = Math.min(maxHP, currentHP + healAmount);

              if (updatedC.hitPoints) {
                return { ...updatedC, hitPoints: { ...updatedC.hitPoints, current: newHP } };
              }
              return { ...updatedC, hp: newHP };
            }
            return c;
          });

          resultPopupData = {
            actorName: featureCharacter.name || 'Character',
            actionName: featureName,
            actionIcon: featureData?.icon || '💚',
            result: `Healed for ${healAmount} HP!`,
            isSuccess: true
          };
          usedBonusAction = featureData?.actionType === 'bonus';
          usedAction = featureData?.actionType === 'action';
          break;
        }

        case 'utility': {
          updatedCharacters = state.characters.map(decrementFeatureUses);

          if (effectConfig?.grantsExtraAction) {
            resultPopupData = {
              actorName: featureCharacter.name || 'Character',
              actionName: featureName,
              actionIcon: featureData?.icon || '⚡',
              result: 'Extra Action Granted!',
              isSuccess: true
            };
          } else {
            resultPopupData = {
              actorName: featureCharacter.name || 'Character',
              actionName: featureName,
              actionIcon: featureData?.icon || '⭐',
              result: 'Activated!',
              isSuccess: true
            };
            usedAction = featureData?.actionType === 'action';
            usedBonusAction = featureData?.actionType === 'bonus';
            usedReaction = featureData?.actionType === 'reaction';
          }
          break;
        }

        default: {
          updatedCharacters = state.characters.map(decrementFeatureUses);
          resultPopupData = {
            actorName: featureCharacter.name || 'Character',
            actionName: featureName,
            actionIcon: featureData?.icon || '⭐',
            result: 'Activated!',
            isSuccess: true
          };
          usedAction = featureData?.actionType === 'action';
          usedBonusAction = featureData?.actionType === 'bonus';
          usedReaction = featureData?.actionType === 'reaction';
        }
      }

      // Build updated turn state
      const updatedTurnState = { ...state.turnState };
      if (usedAction) updatedTurnState.actionUsed = true;
      if (usedBonusAction) updatedTurnState.bonusActionUsed = true;
      if (usedReaction) updatedTurnState.reactionUsed = true;

      return {
        ...state,
        characters: updatedCharacters,
        turnState: updatedTurnState,
        combatLog: [...(state.combatLog || []), {
          type: 'feature_use',
          characterId,
          characterName: featureCharacter.name,
          featureName,
          effectType,
          timestamp: Date.now(),
          round: state.rightPanel?.round || 1
        }],
        actionResultPopup: resultPopupData ? {
          ...resultPopupData,
          timestamp: Date.now()
        } : state.actionResultPopup
      };
    }

    // ========================================================================
    // TOKEN CONTEXT MENU ACTIONS
    // ========================================================================

    case 'CHANGE_TOKEN_SIZE': {
      const { entityId, newSize } = action.payload;

      // Get size configuration
      const sizeScale = getSizeScale(newSize) || 1.0;
      const sizeOccupation = getSizeSpaceOccupation(newSize);

      // Update entity size in characters array
      const updatedCharacters = state.characters.map(char => {
        if (char.id === entityId) {
          return {
            ...char,
            size: newSize,
            sizeScale: sizeScale,
            sizeOccupation: sizeOccupation
          };
        }
        return char;
      });

      // Update entity size in enemies array
      const updatedEnemies = state.enemies.map(enemy => {
        if (enemy.id === entityId) {
          return {
            ...enemy,
            size: newSize,
            sizeScale: sizeScale,
            sizeOccupation: sizeOccupation
          };
        }
        return enemy;
      });

      // Update entity size in turnOrder if present
      const updatedTurnOrder = state.turnOrder.map(entity => {
        if (entity.id === entityId) {
          return {
            ...entity,
            size: newSize,
            sizeScale: sizeScale,
            sizeOccupation: sizeOccupation
          };
        }
        return entity;
      });

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: updatedTurnOrder
      };
    }

    case 'ADD_TO_COMBAT': {
      const { entityId } = action.payload;

      // Find the entity in characters or enemies
      const entity = state.characters.find(c => c.id === entityId) ||
                     state.enemies.find(e => e.id === entityId);

      if (!entity) {
        console.warn('[Combat] ADD_TO_COMBAT: Entity not found:', entityId);
        return state;
      }

      // Check if entity is already in combat
      const alreadyInCombat = state.turnOrder.some(e => e.id === entityId);
      if (alreadyInCombat) {
        return state;
      }

      // Roll initiative for the entity
      const initiativeRoll = Math.floor(Math.random() * 20) + 1;
      const initiative = initiativeRoll + (entity.stats?.dexterity?.modifier || 0);

      // Add to turn order
      const newTurnOrder = [...state.turnOrder, {
        ...entity,
        initiative: initiative,
        initiativeRoll: initiativeRoll
      }];

      // Sort turn order by initiative (highest first)
      newTurnOrder.sort((a, b) => b.initiative - a.initiative);

      // Update the entity's combat status
      const updatedCharacters = state.characters.map(char => {
        if (char.id === entityId) {
          return { ...char, inCombat: true };
        }
        return char;
      });

      const updatedEnemies = state.enemies.map(enemy => {
        if (enemy.id === entityId) {
          return { ...enemy, inCombat: true };
        }
        return enemy;
      });

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: newTurnOrder,
        combatState: state.combatState === 'inactive' ? 'active' : state.combatState
      };
    }

    case 'REMOVE_FROM_COMBAT': {
      const { entityId } = action.payload;

      // Remove from turn order
      const newTurnOrder = state.turnOrder.filter(entity => entity.id !== entityId);

      // Update the entity's combat status
      const updatedCharacters = state.characters.map(char => {
        if (char.id === entityId) {
          return { ...char, inCombat: false };
        }
        return char;
      });

      const updatedEnemies = state.enemies.map(enemy => {
        if (enemy.id === entityId) {
          return { ...enemy, inCombat: false };
        }
        return enemy;
      });

      // If combat is now empty, end combat
      const combatStillActive = newTurnOrder.length > 0;
      const newCombatState = combatStillActive ? state.combatState : 'inactive';

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: newTurnOrder,
        combatState: newCombatState,
        currentTurnIndex: newTurnOrder.length > 0 ? Math.min(state.currentTurnIndex, newTurnOrder.length - 1) : -1
      };
    }

    case 'REMOVE_TOKEN': {
      const { entityId } = action.payload;

      // Remove from characters or enemies array
      const updatedCharacters = state.characters.filter(char => char.id !== entityId);
      const updatedEnemies = state.enemies.filter(enemy => enemy.id !== entityId);

      // Remove from turn order if in combat
      const updatedTurnOrder = state.turnOrder.filter(entity => entity.id !== entityId);

      // If the removed entity was the current turn, adjust current turn index
      let newCurrentTurnIndex = state.currentTurnIndex;
      if (state.turnOrder[state.currentTurnIndex]?.id === entityId) {
        newCurrentTurnIndex = Math.max(0, state.currentTurnIndex - 1);
        if (newCurrentTurnIndex >= updatedTurnOrder.length) {
          newCurrentTurnIndex = updatedTurnOrder.length - 1;
        }
      }

      // If combat is now empty, end combat
      const combatStillActive = updatedTurnOrder.length > 0;
      const newCombatState = combatStillActive ? state.combatState : 'inactive';

      // If the removed entity was selected, deselect it
      const newSelectedChar = state.selectedChar?.id === entityId ? null : state.selectedChar;

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: updatedTurnOrder,
        currentTurnIndex: newCurrentTurnIndex,
        combatState: newCombatState,
        selectedChar: newSelectedChar
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
