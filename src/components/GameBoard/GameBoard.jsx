
import React, { useRef, useEffect, useState } from 'react';
import TokenContextMenu from './TokenContextMenu';
import { useGame } from '../../context/GameContext';
import { FogOfWarManager } from '../../systems/FogOfWarManager';
import { RealTimeVisionManager } from '../../systems/RealTimeVisionManager';
import { DummyTokenManager } from '../../systems/DummyTokenManager';
import { getMonsterImageVariations } from '../../utils/monsterImageLoader';
import { getReachableCells } from '../../utils/pathfinding';
import DiceResult from '../Dice/DiceResult';
import './GameBoard.css';

import { getMapVideoPath } from './GameBoardHelpers';
import { ANIMATION_TYPES } from '../../systems/AnimationManager';
import {
  drawGrid,
  drawWalls,
  drawCustomWalls,
  drawDoors,
  drawMovementRange,
  drawTargetingRange,
  drawTargetHighlighting,
  drawLegalMovesOverlay,
  drawDashMovesOverlay,
  drawPath,
  drawCharacters,
  drawDragRuler,
  drawDraggingCharacter,
  drawHoveredCell,
  drawFogOfWar,
  drawDummyTokens,
  drawSpellTemplate,
  drawZones
} from './GameBoardRenderer';
import { useAutoConfirmMovement, useKeyboardControls, useCanvasResize, useFogOfWarLogic } from './GameBoardHooks';
import { useGameBoardInput } from './useGameBoardInput';
// import Anime4KCanvas from '../Anime4K/Anime4KCanvas';

const GameBoard = () => {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const explorationCanvasRef = useRef(null);
  const fowManagerRef = useRef(new FogOfWarManager());
  const realTimeVisionManagerRef = useRef(new RealTimeVisionManager());
  const dummyTokenManagerRef = useRef(new DummyTokenManager());
  const { state, dispatch, selectCharacter, moveCharacter, setMousePosition, setDragging, updateFogOfWar, updateSettings, toggleDoor, toggleBattlemapRotation, updateZoom, updatePan, updateDummyTokens, animationManager, updateExploredCells, addEnemy, removeCharacter, addCharacterToken, registerScreenshotCallback, allWalls, allDoors } = useGame();
  const [hoveredCell, setHoveredCell] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartPos, setDragStartPos] = useState(null);
  const [draggedCharacter, setDraggedCharacter] = useState(null);
  const [dragCurrentPos, setDragCurrentPos] = useState(null);
  const [currentPath, setCurrentPath] = useState(null);
  const [reachableCells, setReachableCells] = useState(new Set());
  const [dashReachableCells, setDashReachableCells] = useState(new Set());
  const [isDashing, setIsDashing] = useState(false);
  const [isDragOutsideRange, setIsDragOutsideRange] = useState(false);
  const [loadedImages, setLoadedImages] = useState({});
  const [doorIcons, setDoorIcons] = useState({ closed: null, opened: null });
  const frameRotationRef = useRef(0);
  const [isPanning, setIsPanning] = useState(false);
  const [panStartPos, setPanStartPos] = useState(null);
  const [panStartOffset, setPanStartOffset] = useState(null);
  const lastTouchDistanceRef = useRef(null);
  const panDragThresholdPassed = useRef(false);
  const lastMouseTokenId = useRef(null);
  const moveConfirmTimerRef = useRef(null);

  // Custom Hooks
  useAutoConfirmMovement(state, dispatch, moveConfirmTimerRef);
  useKeyboardControls(state, dispatch, moveCharacter, removeCharacter, toggleBattlemapRotation, toggleDoor, canvasRef, videoRef);
  useCanvasResize(state, dispatch, updateSettings, updateFogOfWar, canvasRef, fowManagerRef, realTimeVisionManagerRef);
  useFogOfWarLogic(state, updateFogOfWar, updateExploredCells, canvasRef, explorationCanvasRef, fowManagerRef, realTimeVisionManagerRef);

  // Process hit effects when pendingHitEffect changes
  useEffect(() => {
    if (!state.pendingHitEffect || !animationManager) return;

    const { targetX, targetY, attackerX, attackerY, hitEffect } = state.pendingHitEffect;

    console.log('[GameBoard] Processing hit effect:', hitEffect, 'at', targetX, targetY);

    // Play the hit effect using AnimationManager
    animationManager.playHitImpact(targetX, targetY, hitEffect, attackerX, attackerY);

    // Clear the pending hit effect
    dispatch({ type: 'CLEAR_HIT_EFFECT' });
  }, [state.pendingHitEffect, animationManager, dispatch]);

  // Handle spell charge animations
  useEffect(() => {
    if (!state.spellCharge || !animationManager) return;

    const { casterPosition, chargeEffectType, colorConfig } = state.spellCharge;

    console.log('[GameBoard] Processing spell charge animation:', chargeEffectType);

    // Play the appropriate charge animation based on type
    switch (chargeEffectType) {
      case ANIMATION_TYPES.SPELL_CHARGE_AURA:
        animationManager.playSpellChargeAura(casterPosition.gridX, casterPosition.gridY, colorConfig);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_VORTEX:
        animationManager.playSpellChargeVortex(casterPosition.gridX, casterPosition.gridY, colorConfig);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_RUNES:
        animationManager.playSpellChargeRunes(casterPosition.gridX, casterPosition.gridY, colorConfig);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_SURGE:
        animationManager.playSpellChargeSurge(casterPosition.gridX, casterPosition.gridY, colorConfig);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_RADIANCE:
        animationManager.playSpellChargeRadiance(casterPosition.gridX, casterPosition.gridY, colorConfig);
        break;
      default:
        console.warn('[GameBoard] Unknown spell charge effect type:', chargeEffectType);
        // Fallback to aura charge
        animationManager.playSpellChargeAura(casterPosition.gridX, casterPosition.gridY, colorConfig);
    }

    // Clear the spell charge effect after it's triggered
    dispatch({ type: 'CLEAR_SPELL_CHARGE' });
  }, [state.spellCharge, animationManager, dispatch]);
  
  // Handle Spell Animations
  useEffect(() => {
    if (!state.lastSpellCast || !animationManager) return;

    const { animationConfig, caster, targets } = state.lastSpellCast;

    // Determine targets that were hit vs missed for dodge effect
    const hitTargets = targets.filter(t => t.hit);
    const missedTargets = targets.filter(t => t.missed || t.evaded);

    switch (animationConfig.type) {
        case ANIMATION_TYPES.MAGIC_MISSILE:
            // Pass all targets to magic missile, let it handle multiple
            animationManager.playMagicMissile(caster.gridX, caster.gridY, targets, animationConfig.color);
            break;

        case ANIMATION_TYPES.SPELL_CONE:
            // Calculate generic direction based on first target or center
            let targetX = caster.gridX; // Fallback
            let targetY = caster.gridY;
            if (targets.length > 0) {
               targetX = targets[0].gridX;
               targetY = targets[0].gridY;
            }
            // Use dynamic size if available, otherwise default to 5
            const coneSize = animationConfig.size || 5;
            animationManager.playSpellCone(caster.gridX, caster.gridY, targetX, targetY, animationConfig.color, coneSize);
            // Impact effects on hit targets
            hitTargets.forEach(t => {
                setTimeout(() => {
                    animationManager.playHitImpact(t.gridX, t.gridY, 'flash');
                }, 300);
            });
            break;

        case ANIMATION_TYPES.EXPLOSION:
        case ANIMATION_TYPES.AREA_SPHERE:
            // Usually centered on a target or point. Assuming point is first target loc for now if AOE
            if (targets.length > 0) {
                // For fireball, projectile first
                if (animationConfig.projectile) {
                     const centerTarget = targets[0];
                     animationManager.playSpellProjectile(caster.gridX, caster.gridY, centerTarget.gridX, centerTarget.gridY, animationConfig.color);
                     // Explosion delay
                     setTimeout(() => {
                         animationManager.playSpellExplosion(centerTarget.gridX, centerTarget.gridY, animationConfig.color);
                         hitTargets.forEach(t => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'));
                     }, 400);
                } else {
                     targets.forEach(t => {
                         animationManager.playSpellExplosion(t.gridX, t.gridY, animationConfig.color);
                     });
                }
            }
            break;

        case ANIMATION_TYPES.BEAM:
        case ANIMATION_TYPES.SPELL_BEAM:
             targets.forEach(t => {
                 animationManager.playSpellBeam(caster.gridX, caster.gridY, t.gridX, t.gridY, animationConfig.color);
                 if (t.hit) {
                     setTimeout(() => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'), 600);
                 }
             });
             break;

        case ANIMATION_TYPES.HEAL:
             targets.forEach(t => {
                 animationManager.playFloatingText(t.gridX, t.gridY, "+HP", animationConfig.color.primary);
                 animationManager.playTokenFlash(t.gridX, t.gridY);
             });
             break;

        case ANIMATION_TYPES.SLEEP_ZZZ:
             targets.forEach(t => {
                 animationManager.playSleepEffect(t.gridX, t.gridY);
             });
             break;

        case ANIMATION_TYPES.WALL_RISE:
             // Assuming wall is between caster and target or at target?
             // For Wall of Fire, usually a line or ring.
             // Simplified: draw wall at target location
             if (targets.length > 0) {
                 // Wall logic
                 // If AoE, we probably passed targetLocation
             }
             // Fallback: just play effect at target pos
             targets.forEach(t => {
                 animationManager.playWallRise(t.gridX - 1, t.gridY, t.gridX + 1, t.gridY, animationConfig.color);
             });
             break;

        default:
             // Generic projectile for others
             targets.forEach(t => {
                 animationManager.playSpellProjectile(caster.gridX, caster.gridY, t.gridX, t.gridY, animationConfig.color);
                 if (t.hit) {
                     setTimeout(() => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'), 400);
                 }
             });
             break;
    }

    // Handle Misses (Dodge)
    missedTargets.forEach(t => {
        // Delay slightly to sync with arrival
        setTimeout(() => {
            animationManager.playDodge(t.gridX, t.gridY);
        }, 400);
    });

  }, [state.lastSpellCast, animationManager]);

  // Input Handling Hook
  const {
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleDragOver,
    handleDrop,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    contextMenu,
    setContextMenu
  } = useGameBoardInput({
    canvasRef,
    videoRef,
    state,
    dispatch,
    selectCharacter,
    moveCharacter,
    setMousePosition,
    setDragging,
    toggleDoor,
    updateZoom,
    updatePan,
    updateDummyTokens,
    updateFogOfWar,
    setHoveredCell,
    setIsDragging,
    setDragStartPos,
    setDraggedCharacter,
    setDragCurrentPos,
    setCurrentPath,
    reachableCells,
    dashReachableCells,
    isDragging,
    draggedCharacter,
    dragStartPos,
    dragCurrentPos,
    setIsDragOutsideRange,
    isPanning,
    setIsPanning,
    panStartPos,
    setPanStartPos,
    panStartOffset,
    setPanStartOffset,
    panDragThresholdPassed,
    lastMouseTokenId,
    dummyTokenManagerRef,
    realTimeVisionManagerRef,
    fowManagerRef,
    animationManager,
    lastTouchDistanceRef,
    addEnemy,
    addCharacterToken,
    allWalls,
    allDoors
  });

  // Handle context menu actions
  const handleContextMenuAction = (action, entity) => {
    switch (action) {
      case 'remove':
        removeCharacter(entity.id);
        setContextMenu(null);
        break;

      case 'bigger':
        // Get current size and find next bigger size
        const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
        const currentIndex = sizeOrder.indexOf(entity.size);
        if (currentIndex < sizeOrder.length - 1) {
          const newSize = sizeOrder[currentIndex + 1];
          dispatch({ type: 'CHANGE_TOKEN_SIZE', payload: { entityId: entity.id, newSize } });
        }
        setContextMenu(null);
        break;

      case 'smaller':
        // Get current size and find next smaller size
        const sizeOrderSmaller = ['T', 'S', 'M', 'L', 'H', 'G'];
        const currentIndexSmaller = sizeOrderSmaller.indexOf(entity.size);
        if (currentIndexSmaller > 0) {
          const newSize = sizeOrderSmaller[currentIndexSmaller - 1];
          dispatch({ type: 'CHANGE_TOKEN_SIZE', payload: { entityId: entity.id, newSize } });
        }
        setContextMenu(null);
        break;

      case 'add-to-combat':
        dispatch({ type: 'ADD_TO_COMBAT', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      case 'remove-from-combat':
        dispatch({ type: 'REMOVE_FROM_COMBAT', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      default:
        setContextMenu(null);
        break;
    }
  };

  // Register screenshot callback
  useEffect(() => {
    if (registerScreenshotCallback) {
      registerScreenshotCallback(async () => {
        if (!canvasRef.current || !videoRef.current) return null;

        const canvas = canvasRef.current;
        const video = videoRef.current;

        // Create an offscreen canvas of the viewport size
        const offscreen = document.createElement('canvas');
        offscreen.width = canvas.width;
        offscreen.height = canvas.height;
        const ctx = offscreen.getContext('2d');

        // Fill background
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, offscreen.width, offscreen.height);

        // Draw Video Frame (transformed)
        // Note: Map video is transformed via CSS scale/translate. We must replicate this manually.
        ctx.save();
        ctx.translate(state.panOffsetX, state.panOffsetY);
        ctx.scale(state.zoomScale, state.zoomScale);

        // Check if video is playing/ready
        try {
          if (video.readyState >= 2) { // HAVE_CURRENT_DATA
            ctx.drawImage(video, 0, 0);
          }
        } catch (e) {
          console.warn("Could not draw video to screenshot (likely not loaded or protected)", e);
        }
        ctx.restore();

        // Draw Game Canvas (tokens, grid, etc)
        // The game canvas is transparent and 1:1 with viewport, containing rendered content
        try {
            ctx.drawImage(canvas, 0, 0);
        } catch (e) {
            console.warn("Could not draw canvas to screenshot", e);
        }

        try {
            return offscreen.toDataURL('image/jpeg', 0.8);
        } catch (e) {
            console.warn("Could not export screenshot to Data URL (likely tainted canvas)", e);
            return null;
        }
      });
    }
  }, [registerScreenshotCallback, state.panOffsetX, state.panOffsetY, state.zoomScale]);

  // Effects for loading images and initial setup
  useEffect(() => {
    const closedImg = new Image();
    closedImg.src = '/assets/icons/closed_door_icon.svg';
    closedImg.onload = () => {
      setDoorIcons(prev => ({ ...prev, closed: closedImg }));
    };

    const openedImg = new Image();
    openedImg.src = '/assets/icons/opened_door_icon.svg';
    openedImg.onload = () => {
      setDoorIcons(prev => ({ ...prev, opened: openedImg }));
    };
  }, []);

  // Initialize exploration canvas
  useEffect(() => {
    if (explorationCanvasRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const expCanvas = explorationCanvasRef.current;

      // Only resize if dimensions actually changed to avoid clearing unnecessarily
      if (expCanvas.width !== canvas.width || expCanvas.height !== canvas.height) {
        // Save current exploration data before resize (resizing clears canvas)
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = expCanvas.width;
        tempCanvas.height = expCanvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(expCanvas, 0, 0);

        // Resize exploration canvas
        expCanvas.width = canvas.width;
        expCanvas.height = canvas.height;

        // Restore exploration data (scaled to new size)
        const expCtx = expCanvas.getContext('2d');
        expCtx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height,
                         0, 0, expCanvas.width, expCanvas.height);
      }
    }
  }, [state.gridConfiguration]);

  useEffect(() => {
    const imagesToLoad = [...state.characters, ...state.enemies].reduce((acc, entity) => {
      if (entity.portraitPath && !loadedImages[entity.portraitPath]) {
        acc[entity.portraitPath] = { path: entity.portraitPath, entity };
      }
      if (entity.framePath && !loadedImages[entity.framePath]) {
        acc[entity.framePath] = { path: entity.framePath, entity };
      }
      return acc;
    }, {});

    Object.keys(imagesToLoad).forEach(path => {
      const { entity } = imagesToLoad[path];
      const img = new Image();
      img.src = path;

      img.onload = () => {
        setLoadedImages(prev => ({ ...prev, [path]: img }));
      };

      img.onerror = () => {
        // Try alternative filename variations for monster tokens
        if (entity.name && entity.source) {
          const variations = getMonsterImageVariations(entity.name, entity.source);
          let currentIndex = variations.findIndex(v => path.includes(v.replace('/assets/monsters/images/', '')));

          if (currentIndex !== -1 && currentIndex < variations.length - 1) {
            const nextVariation = variations[currentIndex + 1];
            img.src = nextVariation;
          } else {
            // Don't use a fallback image - let the token render without a portrait
            // The drawToken function will handle this by drawing a colored circle instead
          }
        }
      };
    });
  }, [state.characters, state.enemies]);

  /**
   * Get the movement speed in squares for a character
   * Converts feet to squares (5 ft per square)
   */
  const getMovementSquares = (entity) => {
    if (!entity) return 6; // Default 30ft = 6 squares
    
    // Check for speed object (D&D 5e format)
    if (entity.speed?.walk) {
      return Math.floor(entity.speed.walk / 5);
    }
    // Check for flat speed value (monsters)
    if (typeof entity.speed === 'number') {
      return Math.floor(entity.speed / 5);
    }
    // Fallback to default 30ft movement
    return 6;
  };

  // Recalculate reachable cells when character selection changes OR movement mode activates
  useEffect(() => {
    // Priority 1: Movement mode active - show range for moving character
    if (state.movementMode?.active && state.movementMode.characterId) {
      const movingChar = state.characters.find(c => c.id === state.movementMode.characterId);
      if (movingChar && allWalls) {
        // Use original position from pendingMovement if it exists, otherwise use character's current position
        const originX = state.pendingMovement?.fromX ?? movingChar.gridX;
        const originY = state.pendingMovement?.fromY ?? movingChar.gridY;

        // Get movement speed in squares from character data
        const movementSquares = getMovementSquares(movingChar);

        const reachable = getReachableCells(
          originX,
          originY,
          movementSquares,
          allWalls,
          state.gridConfiguration.gridColumns,
          state.gridConfiguration.gridRows,
          state.gridSize,
          state.gridConfiguration?.gridOffsetX || state.gridOffsetX,
          state.gridConfiguration?.gridOffsetY || state.gridOffsetY,
          state.mapDataDimensions,
          state.settings.physicalGridSize === 'freegrid',
          canvasRef.current,
          state.gridConfiguration
        );
        setReachableCells(reachable);
        
        // Calculate dash range (double movement) for orange overlay
        if (isDashing) {
          const dashReachable = getReachableCells(
            originX,
            originY,
            movementSquares * 2,
            allWalls,
            state.gridConfiguration.gridColumns,
            state.gridConfiguration.gridRows,
            state.gridSize,
            state.gridConfiguration?.gridOffsetX || state.gridOffsetX,
            state.gridConfiguration?.gridOffsetY || state.gridOffsetY,
            state.mapDataDimensions,
            state.settings.physicalGridSize === 'freegrid',
            canvasRef.current,
            state.gridConfiguration
          );
          // Only include cells that are NOT in normal range
          const dashOnlyCells = new Set();
          dashReachable.forEach(cell => {
            if (!reachable.has(cell)) {
              dashOnlyCells.add(cell);
            }
          });
          setDashReachableCells(dashOnlyCells);
        } else {
          setDashReachableCells(new Set());
        }
      }
    }
    // Priority 2: Selected character (normal behavior)
    else if (state.selectedChar && allWalls) {
      // Get movement speed in squares from character data
      const movementSquares = getMovementSquares(state.selectedChar);

      const reachable = getReachableCells(
        state.selectedChar.gridX,
        state.selectedChar.gridY,
        movementSquares,
        allWalls,
        state.gridConfiguration.gridColumns,
        state.gridConfiguration.gridRows,
        state.gridSize,
        state.gridConfiguration?.gridOffsetX || state.gridOffsetX,
        state.gridConfiguration?.gridOffsetY || state.gridOffsetY,
        state.mapDataDimensions,
        state.settings.physicalGridSize === 'freegrid',
        canvasRef.current,
        state.gridConfiguration
      );
      setReachableCells(reachable);
      
      // Calculate dash range (double movement) for orange overlay
      if (isDashing) {
        const dashReachable = getReachableCells(
          state.selectedChar.gridX,
          state.selectedChar.gridY,
          movementSquares * 2,
          allWalls,
          state.gridConfiguration.gridColumns,
          state.gridConfiguration.gridRows,
          state.gridSize,
          state.gridConfiguration?.gridOffsetX || state.gridOffsetX,
          state.gridConfiguration?.gridOffsetY || state.gridOffsetY,
          state.mapDataDimensions,
          state.settings.physicalGridSize === 'freegrid',
          canvasRef.current,
          state.gridConfiguration
        );
        // Only include cells that are NOT in normal range
        const dashOnlyCells = new Set();
        dashReachable.forEach(cell => {
          if (!reachable.has(cell)) {
            dashOnlyCells.add(cell);
          }
        });
        setDashReachableCells(dashOnlyCells);
      } else {
        setDashReachableCells(new Set());
      }
    } else {
      setReachableCells(new Set());
      setDashReachableCells(new Set());
    }
  }, [state.selectedChar, state.movementMode, state.characters, allWalls, state.gridConfiguration, state.gridSize, state.gridOffsetX, state.gridOffsetY, state.mapDataDimensions, state.settings.physicalGridSize, isDashing]);

  // Listen for dash action from the HUD
  useEffect(() => {
    const handleDashAction = (event) => {
      if (event.detail?.type === 'DASH') {
        setIsDashing(true);
      }
    };
    
    window.addEventListener('gameAction', handleDashAction);
    return () => window.removeEventListener('gameAction', handleDashAction);
  }, []);

  // Reset dash state when turn ends or character deselected
  useEffect(() => {
    setIsDashing(false);
    setDashReachableCells(new Set());
  }, [state.currentTurnIndex, state.selectedChar?.id]);

  // Update dummy token config when it changes
  useEffect(() => {
    if (dummyTokenManagerRef.current && state.dummyTokenConfig) {
      dummyTokenManagerRef.current.updateConfig(state.dummyTokenConfig);
    }
  }, [state.dummyTokenConfig]);

  // Continuous update for dummy token animations and vision
  useEffect(() => {
    if (!state.dummyTokenMode) return;

    const updateInterval = setInterval(() => {
      const tokens = dummyTokenManagerRef.current.getActiveTokens();
      updateDummyTokens(tokens);

      // Trigger vision update if fog of war is enabled
      if (state.settings.fogOfWarEnabled && tokens.length > 0) {
        if (state.visionSystem === 'realtime_vision') {
          const stateWithCanvas = { ...state, canvas: canvasRef.current, dummyTokens: tokens };
          const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(stateWithCanvas, true);
          updateFogOfWar(visionData);
        } else {
          const stateWithCanvas = { ...state, canvas: canvasRef.current, dummyTokens: tokens };
          const fowData = fowManagerRef.current.calculateFogOfWar(stateWithCanvas, state.visionSystem, true);
          updateFogOfWar(fowData);
        }
      }
    }, 33); // 30fps - throttled for better performance during drag

    return () => clearInterval(updateInterval);
  }, [state.dummyTokenMode, state.settings.fogOfWarEnabled, state.visionSystem, state.settings.physicalGridSize, updateDummyTokens, updateFogOfWar]);

  // Add wheel event listener
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd);

    return () => {
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleWheel, handleTouchStart, handleTouchMove, handleTouchEnd]);

  // Preserve token selection when page visibility changes (alt-tab, minimize, etc.)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && state.selectedChar) {
        // Ensure selection is preserved when returning to the page
        // Use setTimeout to ensure DOM is fully ready
        setTimeout(() => {
          // Dispatch an action to ensure the selection remains active
          // This is a no-op that just ensures the state is preserved
          dispatch({ type: 'SELECT_CHARACTER', payload: state.selectedChar });
        }, 100);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [state.selectedChar, dispatch]);

  // Preserve token selection when window gains focus (alt-tab back to game)
  useEffect(() => {
    const handleFocus = () => {
      if (state.selectedChar) {
        // Ensure selection is preserved when returning to the game
        setTimeout(() => {
          dispatch({ type: 'SELECT_CHARACTER', payload: state.selectedChar });
        }, 100);
      }
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [state.selectedChar, dispatch]);

  // Helper function to calculate correct grid offsets for free grid mode
  // Note: This logic is now unified in state.gridConfiguration.gridOffsetX/Y
  // We simply return those values, or fallback to state.gridOffsetX/Y
  const getEffectiveGridOffsets = () => {
    // Check gridConfiguration first (should be the source of truth now)
    if (state.gridConfiguration && typeof state.gridConfiguration.gridOffsetX === 'number') {
        return {
            offsetX: state.gridConfiguration.gridOffsetX,
            offsetY: state.gridConfiguration.gridOffsetY
        };
    }
    // Fallback to root state properties
    return { offsetX: state.gridOffsetX, offsetY: state.gridOffsetY };
  };

  // Vision update during drag - per_square mode (updates when entering new grid square)
  useEffect(() => {
    if (!state.settings.fogOfWarEnabled) return;
    if (state.settings.visionUpdateMode !== 'per_square') return;
    if (!isDragging || !draggedCharacter || !dragCurrentPos) return;

    const { offsetX, offsetY } = getEffectiveGridOffsets();
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
    const gridX = Math.floor((dragCurrentPos.worldX - offsetX) / gridSize);
    const gridY = Math.floor((dragCurrentPos.worldY - offsetY) / gridSize);

    const tempState = {
      ...state,
      selectedChar: { ...draggedCharacter, gridX, gridY },
      characters: state.characters.map(char =>
        char.id === draggedCharacter.id
          ? { ...char, gridX, gridY }
          : char
      ),
      // Ensure tempState uses the correct grid size for calculation
      gridSize: gridSize
    };

    if (state.visionSystem === 'realtime_vision') {
      const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(tempState, true);
      updateFogOfWar(visionData);
    } else {
      const fowData = fowManagerRef.current.calculateFogOfWar(tempState, state.visionSystem, true);
      updateFogOfWar(fowData);
    }
  }, [dragCurrentPos?.gridX, dragCurrentPos?.gridY, state.settings.visionUpdateMode, state.gridConfiguration?.gridCellSize]);

  // Vision update during drag - realtime mode (updates on every pixel movement)
  // Throttle ref to limit updates to 30fps for better performance
  const lastVisionUpdateRef = useRef(0);
  
  useEffect(() => {
    if (!state.settings.fogOfWarEnabled) return;
    if (state.settings.visionUpdateMode !== 'realtime') return;
    if (!isDragging || !draggedCharacter || !dragCurrentPos) return;

    // Throttle vision updates to 30fps (33ms) during drag
    const now = Date.now();
    if (now - lastVisionUpdateRef.current < 33) return;
    lastVisionUpdateRef.current = now;

    // For realtime update mode:
    // - Real-Time Vision system uses FRACTIONAL coordinates for pixel-perfect smoothness
    // - Other systems use ROUNDED coordinates (still updates every frame, but snaps to grid)

    const { offsetX, offsetY } = getEffectiveGridOffsets();
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;

    let gridX, gridY;
    if (state.visionSystem === 'realtime_vision') {
      // Always use fractional coordinates for realtime vision - no rounding
      gridX = (dragCurrentPos.worldX - offsetX) / gridSize;
      gridY = (dragCurrentPos.worldY - offsetY) / gridSize;
    } else {
      // Rounded coordinates for other systems in realtime mode
      gridX = Math.round((dragCurrentPos.worldX - offsetX) / gridSize);
      gridY = Math.round((dragCurrentPos.worldY - offsetY) / gridSize);
    }

    const tempState = {
      ...state,
      selectedChar: { ...draggedCharacter, gridX, gridY },
      characters: state.characters.map(char =>
        char.id === draggedCharacter.id
          ? { ...char, gridX, gridY }
          : char
      ),
      gridSize: gridSize
    };

    if (state.visionSystem === 'realtime_vision') {
      const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(tempState, true);
      updateFogOfWar(visionData);
    } else {
      const fowData = fowManagerRef.current.calculateFogOfWar(tempState, state.visionSystem, true);
      updateFogOfWar(fowData);
    }
  }, [isDragging, dragCurrentPos, draggedCharacter, state.settings.visionUpdateMode, state.settings.fogOfWarEnabled, state.visionSystem, state.gridConfiguration?.gridCellSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const animate = () => {
      frameRotationRef.current = (frameRotationRef.current + 2) % 360;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (state.settings.fogOfWarEnabled) {
        drawFogOfWar(ctx, state, canvasRef, explorationCanvasRef);
      }

      drawGrid(ctx, state, canvasRef);
      if (state.settings.showMapWalls) {
        drawWalls(ctx, state, canvasRef, videoRef);
      }
      drawDoors(ctx, state, canvasRef, videoRef, doorIcons);
      
      // Draw custom walls (from wall drawing tool)
      if (state.customWalls && state.customWalls.length > 0) {
        drawCustomWalls(ctx, state, canvasRef);
      }
      
      // Draw zones (spawn zones, no-touch zones) when in debug mode
      drawZones(ctx, state);

      // Show movement range when movement mode is active
      if (state.movementMode?.active && state.movementMode.characterId) {
        const movingChar = state.characters.find(c => c.id === state.movementMode.characterId);
        if (movingChar) {
          drawMovementRange(ctx, state, movingChar, reachableCells);
        }
      }

      // Show targeting range when targeting mode is active
      if (state.targetingMode?.active && state.targetingMode.characterId) {
        const attacker = state.characters.find(c => c.id === state.targetingMode.characterId);
        if (attacker) {
          drawTargetingRange(ctx, state, attacker, state.targetingMode.range, state.targetingMode.attackType);
          // Draw target highlighting (valid targets with colored rings, friendly-fire warnings)
          drawTargetHighlighting(ctx, state, attacker);
        }
      }

      if (state.showMovementGrid && state.selectedChar) {
        drawMovementRange(ctx, state, state.selectedChar, reachableCells);
      }

      if (state.settings.showLegalMoves && state.selectedChar) {
        drawLegalMovesOverlay(ctx, state, reachableCells);
        // Draw dash movement overlay (orange) on top of normal movement (green)
        if (dashReachableCells.size > 0) {
          drawDashMovesOverlay(ctx, state, dashReachableCells);
        }
      }

      if (currentPath && !state.settings.dragRulerEnabled) {
        drawPath(ctx, state, currentPath);
      }

      // Always draw regular characters
      drawCharacters(ctx, state, canvasRef, loadedImages, isDragging, draggedCharacter, frameRotationRef.current, animationManager);
      
      // Draw dummy tokens on top when mode is enabled
      if (state.dummyTokenMode) {
        drawDummyTokens(ctx, state, state.panOffsetX, state.panOffsetY, state.zoomScale);
      }

      if (hoveredCell && state.selectedChar) {
        drawHoveredCell(ctx, state, canvasRef, hoveredCell);
      }

      if (isDragging && draggedCharacter && dragCurrentPos) {
        if (state.settings.dragRulerEnabled && dragStartPos) {
          drawDragRuler(ctx, state, canvasRef, dragStartPos, dragCurrentPos, draggedCharacter);
        }
        drawDraggingCharacter(ctx, state, draggedCharacter, dragCurrentPos, loadedImages, frameRotationRef.current, animationManager, isDragOutsideRange);
      }

      // Draw Spell Templates (Targeting Mode)
      drawSpellTemplate(ctx, state, canvasRef);

      // Render animations (apply zoom and pan transformations)
      if (animationManager) {
        ctx.save();
        ctx.translate(state.panOffsetX, state.panOffsetY);
        ctx.scale(state.zoomScale, state.zoomScale);
        animationManager.render(ctx, state.gridConfiguration?.gridCellSize || state.gridSize, state.gridConfiguration?.gridOffsetX || state.gridOffsetX, state.gridConfiguration?.gridOffsetY || state.gridOffsetY);
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [state, hoveredCell, isDragging, draggedCharacter, dragCurrentPos, reachableCells, currentPath, loadedImages, doorIcons]);


  return (
    <div className="game-board">
      <div
        className="battlemap-container"
        style={{
          transform: `rotate(${state.battlemapRotation}deg)`,
          transition: 'transform 0.5s ease'
        }}
      >
        <video
          ref={videoRef}
          className="map-video"
          autoPlay
          loop
          muted
          playsInline
          key={state.selectedMap}
          style={{
            transform: `translate(${state.panOffsetX}px, ${state.panOffsetY}px) scale(${state.zoomScale})`,
            transformOrigin: '0 0',
            opacity: state.settings.anime4KMode ? 0 : 1
          }}
        >
          <source
            src={getMapVideoPath(state.selectedMap)}
            type="video/webm"
          />
        </video>
        {/* {state.settings.anime4KMode && (
            <Anime4KCanvas
                videoRef={videoRef}
                mode={state.settings.anime4KMode}
                className="map-video"
                style={{
                    transform: `translate(${state.panOffsetX}px, ${state.panOffsetY}px) scale(${state.zoomScale})`,
                    transformOrigin: '0 0',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    zIndex: 0
                }}
            />
        )} */}
        <canvas
          ref={canvasRef}
          className="game-canvas"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        />
        <canvas
          ref={explorationCanvasRef}
          style={{ display: 'none' }}
        />
      </div>

      {state.currentDiceRoll && !state.settings.use3DDice && (
        <>
          <DiceResult
            rollResult={state.currentDiceRoll}
            onClose={() => dispatch({ type: 'CLEAR_DICE_RESULT' })}
            skillName={state.currentDiceRoll.skillName}
            targetNumber={state.currentDiceRoll.targetNumber}
            corner="bottom-center"
            character={state.currentDiceRoll.character}
            rotated={false}
          />
          <DiceResult
            rollResult={state.currentDiceRoll}
            onClose={() => dispatch({ type: 'CLEAR_DICE_RESULT' })}
            skillName={state.currentDiceRoll.skillName}
            targetNumber={state.currentDiceRoll.targetNumber}
            corner="top-center"
            character={state.currentDiceRoll.character}
            rotated={true}
          />
        </>
      )}

      {/* Token Context Menu */}
      {contextMenu && (
        <TokenContextMenu
          position={contextMenu.position}
          entity={contextMenu.entity}
          onClose={() => setContextMenu(null)}
          onAction={(action) => handleContextMenuAction(action, contextMenu.entity)}
        />
      )}
    </div>
  );
};

export default GameBoard;
