
import React, { useRef, useEffect, useState } from 'react';
import TokenContextMenu from './TokenContextMenu';
import ItemCacheContextMenu from './ItemCacheContextMenu';
import { useGame } from '../../context/GameContext';
import { getGridPosition } from './GameBoardInputHelpers';
import { FogOfWarManager } from '../../systems/FogOfWarManager';
import { RealTimeVisionManager } from '../../systems/RealTimeVisionManager';
import { DummyTokenManager } from '../../systems/DummyTokenManager';
import { getMonsterImageVariations } from '../../utils/monsterImageLoader';
import { createEntityInstance, parse5eToolsMonster } from '../../utils/monsterDataParser';
import { normalizePathForRenderer } from '../../utils/pathUtils';
import {
  getReachableCells,
  getReachableCellsForLargeToken,
  isStraightLineBlocked
} from '../../utils/pathfinding';
import { getSizeSpaceOccupation, normalizeSizeToCode } from '../../config/sizeModifiers';
import { canPerformAction, getEntityHPDisplay, canSeeThroughFog, ROLES } from '../../utils/networkPrivileges';
import DiceResult from '../Dice/DiceResult';
import './GameBoard.css';

import { getMapVideoPath } from './GameBoardHelpers';
import { ANIMATION_TYPES } from '../../systems/AnimationManager';
import { getSpellAnimationConfig } from '../../utils/spellEffects';
import { getClassAbilityAnimation } from '../../data/classAbilityAnimations';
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
  drawPendingAIMoves,
  drawSpellTemplate,
  drawSpellTargetHighlighting,
  drawZones,
  drawLevelsPanelZones,
  drawFloorItems,
  drawFloorItemTooltip,
  drawMonsterSuggestionPreview
} from './GameBoardRenderer';
import { drawMorphedMapRegions } from './GameBoardRendererMorphing';
import { useAutoConfirmMovement, useKeyboardControls, useCanvasResize, useFogOfWarLogic } from './GameBoardHooks';
import { useGameBoardInput } from './useGameBoardInput';
import { useLevelsZoneMonitoring } from '../../hooks/useLevelsZoneMonitoring';
import BoardEffectIndicators from './BoardEffectIndicators';
import Anime4KCanvas from '../Anime4K/Anime4KCanvas';

const SUSTAINED_SPELL_VISUAL_TYPES = new Set([
  ANIMATION_TYPES.AURA_SPIN,
  ANIMATION_TYPES.SANCTUARY_SHIELD,
  ANIMATION_TYPES.MIRROR_IMAGE,
  ANIMATION_TYPES.BLUR_FIELD,
  ANIMATION_TYPES.HASTE_SURGE,
  ANIMATION_TYPES.HOLD_PERSON,
  ANIMATION_TYPES.SLOW_FIELD,
  ANIMATION_TYPES.HYPNOTIC_PATTERN,
  ANIMATION_TYPES.SLEEP_CLOUD,
  ANIMATION_TYPES.CLOUDKILL,
  ANIMATION_TYPES.DARKNESS_CLOUD,
  ANIMATION_TYPES.SPIRIT_GUARDIANS,
  ANIMATION_TYPES.FAERIE_FIRE,
  ANIMATION_TYPES.VINE_GROWTH,
  ANIMATION_TYPES.WEB_TRAP,
  ANIMATION_TYPES.GREASE_SLICK,
  ANIMATION_TYPES.INSECT_SWARM,
  ANIMATION_TYPES.LIGHTNING_STORM,
  ANIMATION_TYPES.BLADE_BARRIER,
  ANIMATION_TYPES.MOONBEAM,
  ANIMATION_TYPES.WALL_RISE,
  ANIMATION_TYPES.WALL_OF_FORCE,
  ANIMATION_TYPES.FORCECAGE,
  ANIMATION_TYPES.CLOUD_OF_DAGGERS,
  ANIMATION_TYPES.BIGBYS_HAND,
  ANIMATION_TYPES.RESILIENT_SPHERE,
  ANIMATION_TYPES.TIME_STOP,
  ANIMATION_TYPES.CONFUSION_FIELD,
  ANIMATION_TYPES.SPELL_SIGNATURE,
  ANIMATION_TYPES.FAIRY_LIGHTS,
  ANIMATION_TYPES.HEALING_PARTICLES,
  ANIMATION_TYPES.HOLY_BEAM
]);

const getSustainedLoopDuration = (type) => {
  switch (type) {
    case ANIMATION_TYPES.MIRROR_IMAGE:
    case ANIMATION_TYPES.BLUR_FIELD:
      return 1800;
    case ANIMATION_TYPES.HASTE_SURGE:
      return 1400;
    case ANIMATION_TYPES.SANCTUARY_SHIELD:
    case ANIMATION_TYPES.HOLD_PERSON:
      return 2200;
    case ANIMATION_TYPES.AURA_SPIN:
      return 2200;
    case ANIMATION_TYPES.WEB_TRAP:
    case ANIMATION_TYPES.VINE_GROWTH:
    case ANIMATION_TYPES.GREASE_SLICK:
    case ANIMATION_TYPES.DARKNESS_CLOUD:
    case ANIMATION_TYPES.CLOUDKILL:
      return 3200;
    case ANIMATION_TYPES.LIGHTNING_STORM:
      return 3600;
    case ANIMATION_TYPES.WALL_OF_FORCE:
      return 3000;
    case ANIMATION_TYPES.FORCECAGE:
      return 3400;
    case ANIMATION_TYPES.CLOUD_OF_DAGGERS:
      return 1900;
    case ANIMATION_TYPES.BIGBYS_HAND:
      return 2600;
    case ANIMATION_TYPES.TIME_STOP:
      return 2400;
    case ANIMATION_TYPES.CONFUSION_FIELD:
      return 2600;
    case ANIMATION_TYPES.RESILIENT_SPHERE:
      return 2200;
    case ANIMATION_TYPES.SPELL_SIGNATURE:
      return 2800;
    case ANIMATION_TYPES.FAIRY_LIGHTS:
      return 2400;
    default:
      return 2600;
  }
};

const GameBoard = () => {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const mapSourceRef = useRef(null);
  const explorationCanvasRef = useRef(null);
  const fowManagerRef = useRef(new FogOfWarManager());
  const realTimeVisionManagerRef = useRef(new RealTimeVisionManager());
  const dummyTokenManagerRef = useRef(new DummyTokenManager());
  // Offscreen cache for fog of war: drawFogOfWar paints into this canvas only
  // when the underlying inputs change, otherwise the live frame just blits it.
  const fogCacheRef = useRef({ canvas: null, sig: null });
  const [anime4KReady, setAnime4KReady] = useState(false);
  const { state, dispatch, selectCharacter, moveCharacter, setMousePosition, setDragging, updateFogOfWar, updateSettings, toggleDoor, toggleBattlemapRotation, updateZoom, updatePan, updateDummyTokens, animationManager, weatherManager, timeOfDayManager, updateExploredCells, addEnemy, removeCharacter, addCharacterToken, registerScreenshotCallback, allWalls, allDoors } = useGame();

  // Check if we're in Gauntlet rest phase - skip rendering to save resources
  const isGauntletRestPhase = state.gauntletModeActive && (
    state.gauntletState?.phase === 'rest' ||
    state.gauntletState?.isRestPhase ||
    state.gauntletState?.step === 'hub'
  );

  // Skip heavy rendering during rest phase - the RestPhaseScreen overlay covers everything anyway
  if (isGauntletRestPhase) {
    return (
      <div className="game-board game-board-rest-phase">
        <div className="rest-phase-placeholder">
          {/* Empty placeholder - RestPhaseScreen handles all UI during rest */}
        </div>
      </div>
    );
  }
  const [hoveredCell, setHoveredCell] = useState(null);
  const [hoveredFloorItem, setHoveredFloorItem] = useState(null);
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
  const [panStartOffset, setPanStartOffset] = useState({ x: 0, y: 0 });
  const panDragThresholdPassed = useRef(false);
  const lastMouseTokenId = useRef(null);
  const lastTouchDistanceRef = useRef(null);
  const moveConfirmTimerRef = useRef(null);
  const [loadedMorphMaps, setLoadedMorphMaps] = useState({});
  const morphTransitionsRef = useRef({}); // { zoneId: { opacity, direction, startTime } }
  const springPosRef = useRef(null);
  const ghostTrailRef = useRef([]);
  const lastClassAbilityEventRef = useRef(null);

  // Ref to always hold the latest state for animation rendering
  // This prevents stale closure issues when tokens cause frequent re-renders
  const stateRef = useRef(state);
  stateRef.current = state;

  // Custom Hooks
  useAutoConfirmMovement(state, dispatch, moveConfirmTimerRef);
  useKeyboardControls(state, dispatch, moveCharacter, removeCharacter, toggleBattlemapRotation, toggleDoor, canvasRef, videoRef, hoveredFloorItem);
  useCanvasResize(state, dispatch, updateSettings, updateFogOfWar, canvasRef, fowManagerRef, realTimeVisionManagerRef);
  useFogOfWarLogic(state, updateFogOfWar, updateExploredCells, canvasRef, explorationCanvasRef, fowManagerRef, realTimeVisionManagerRef);

  // Levels Zone Monitoring - detects when friendly tokens enter building zones
  useLevelsZoneMonitoring(state, dispatch);

  // Clear hoveredFloorItem if the cache no longer exists (was picked up or removed)
  useEffect(() => {
    if (hoveredFloorItem && state.floorItemCaches) {
      const stillExists = state.floorItemCaches.some(cache => cache.id === hoveredFloorItem.id);
      if (!stillExists) {
        setHoveredFloorItem(null);
      }
    }
  }, [state.floorItemCaches, hoveredFloorItem]);

  // Process hit effects when pendingHitEffect changes
  useEffect(() => {
    if (!state.pendingHitEffect || !animationManager) return;

    const { targetX, targetY, attackerX, attackerY, hitEffect } = state.pendingHitEffect;


    // Play the hit effect using AnimationManager
    animationManager.playHitImpact(targetX, targetY, hitEffect, attackerX, attackerY);

    // Clear the pending hit effect
    dispatch({ type: 'CLEAR_HIT_EFFECT' });
  }, [state.pendingHitEffect, animationManager, dispatch]);

  useEffect(() => {
    const event = state.lastClassAbility;
    if (!event || !animationManager || lastClassAbilityEventRef.current === event.eventId) return;

    const findEntity = (id) => {
      if (id == null) return null;
      return state.playerCharacters?.get?.(id)
        || state.playerCharacters?.get?.(String(id))
        || [...(state.characters || []), ...(state.enemies || []), ...(state.turnOrder || [])]
          .find(entity => String(entity.id) === String(id));
    };
    const actor = findEntity(event.characterId);
    if (!actor || actor.gridX == null || actor.gridY == null) return;

    const config = event.animationConfig || getClassAbilityAnimation(event.abilityId);
    if (!config) return;
    const requestedTarget = findEntity(event.targetId);
    const target = config.targetMode === 'target' && requestedTarget ? requestedTarget : actor;

    animationManager.createAnimation(ANIMATION_TYPES.CLASS_ABILITY, {
      x: target.gridX,
      y: target.gridY,
      fromX: actor.gridX,
      fromY: actor.gridY,
      toX: target.gridX,
      toY: target.gridY,
      abilityId: event.abilityId,
      className: config.className,
      color: config.primary,
      secondaryColor: config.secondary,
      radius: config.radius,
      duration: config.duration,
      persistent: false
    });
    lastClassAbilityEventRef.current = event.eventId;
  }, [state.lastClassAbility, state.playerCharacters, state.characters, state.enemies, state.turnOrder, animationManager]);

  // Process attack animations when activeAttackAnimation changes
  useEffect(() => {
    if (!state.activeAttackAnimation?.active || !animationManager) return;

    const { attackType, attacker, target, options = {} } = state.activeAttackAnimation;


    // Play the appropriate attack animation based on type
    let clearDelay = 100;

    if (attacker && target) {
      if (attackType === 'spiritualWeapon' || attacker.isSpectralWeapon || attacker.special === 'spectralWeapon') {
        const strikeAnimation = animationManager.playSpiritualWeaponStrike(attacker, target, {
          ...options,
          hitEffectType: options.hitEffectType || state.settings?.hitEffect || 'pushback'
        });
        clearDelay = strikeAnimation?.params?.duration || options.duration || 900;
      } else {
        animationManager.playWeaponAttack(attackType, attacker, target, options);
      }
    }

    const clearTimer = setTimeout(() => {
      dispatch({ type: 'CLEAR_ATTACK_ANIMATION' });
    }, clearDelay);

    return () => clearTimeout(clearTimer);
  }, [state.activeAttackAnimation, animationManager, dispatch]);

  // Process hit animations when activeHitAnimation changes
  useEffect(() => {
    if (!state.activeHitAnimation?.active || !animationManager) return;

    const { targetId, targetPosition, hitType, damage, damageType } = state.activeHitAnimation;

    // Find target position from targetId if not provided
    let targetX = targetPosition?.gridX;
    let targetY = targetPosition?.gridY;

    if (targetX === undefined || targetY === undefined) {
      // Find the target entity to get position
      const targetEntity = state.characters.find(c => c.id === targetId) ||
        state.enemies.find(e => e.id === targetId);
      if (targetEntity) {
        targetX = targetEntity.gridX;
        targetY = targetEntity.gridY;
      }
    }

    if (targetX !== undefined && targetY !== undefined) {

      // Play the appropriate hit effect based on type
      if (hitType === 'crit') {
        // Critical hit - flash and shake
        animationManager.playHitImpact(targetX, targetY, 'flash');
        animationManager.playTokenFlash(targetX, targetY);
      } else if (hitType === 'heal') {
        // Healing - green glow
        animationManager.playFloatingText(targetX, targetY, `+${damage}`, '#00ff00');
      } else {
        // Normal damage - pushback/flash effect
        animationManager.playHitImpact(targetX, targetY, 'flash');
      }

      // Show floating damage number
      if (damage && hitType !== 'heal') {
        animationManager.playFloatingText(targetX, targetY, `-${damage}`, '#ff4444');
      }
    }

    // Clear the hit animation after a short delay
    setTimeout(() => {
      dispatch({ type: 'CLEAR_HIT_ANIMATION' });
    }, 100);
  }, [state.activeHitAnimation, animationManager, dispatch, state.characters, state.enemies]);

  // Handle spell charge animations
  useEffect(() => {
    if (!state.spellCharge || !animationManager) return;

    const { casterPosition, chargeEffectType, colorConfig, duration } = state.spellCharge;
    const chargeDuration = duration || 2000; // Default 2 seconds


    // Play the appropriate charge animation based on type
    switch (chargeEffectType) {
      case ANIMATION_TYPES.SPELL_CHARGE_AURA:
        animationManager.playSpellChargeAura(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_VORTEX:
        animationManager.playSpellChargeVortex(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_RUNES:
        animationManager.playSpellChargeRunes(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_SURGE:
        animationManager.playSpellChargeSurge(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
        break;
      case ANIMATION_TYPES.SPELL_CHARGE_RADIANCE:
        animationManager.playSpellChargeRadiance(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
        break;
      case 'SPELL_CHARGE_AURA': // Also accept string version
        animationManager.playSpellChargeAura(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
        break;
      default:
        console.warn('[GameBoard] Unknown spell charge effect type:', chargeEffectType);
        // Fallback to aura charge
        animationManager.playSpellChargeAura(casterPosition.gridX, casterPosition.gridY, colorConfig, chargeDuration);
    }

    // Clear the spell charge effect after it's triggered
    dispatch({ type: 'CLEAR_SPELL_CHARGE' });
  }, [state.spellCharge, animationManager, dispatch]);

  // Handle Spell Animations
  useEffect(() => {
    if (!state.lastSpellCast || !animationManager) {
      if (state.lastSpellCast && !animationManager) {
        console.warn('[GameBoard] Spell animation: animationManager not available');
      }
      return;
    }

    const { animationConfig, caster, targets } = state.lastSpellCast;


    // Determine targets that were hit vs missed for dodge effect
    const hitTargets = targets.filter(t => t.hit);
    const missedTargets = targets.filter(t => t.missed || t.evaded);
    const colorConfig = animationConfig.color || { primary: '#9370DB', secondary: '#DDA0DD' };
    const primaryTarget = targets[0] || caster;
    const affectedTargets = targets.length > 0 ? targets : [caster];
    const centeredParams = (target, duration = 1200, extra = {}) => {
      const measuredWidth = extra.width || animationConfig.width;
      const measuredHeight = extra.height || animationConfig.height;
      const measuredRadius = measuredWidth || measuredHeight
        ? Math.max(measuredWidth || 0, measuredHeight || 0) / 2
        : 3;

      return {
        x: target.gridX,
        y: target.gridY,
        duration,
        color: colorConfig.primary,
        secondaryColor: colorConfig.secondary,
        colorConfig,
        radius: animationConfig.radius || animationConfig.size || extra.radius || measuredRadius,
        ...extra
      };
    };
    const playCentered = (type, target, duration = 1200, extra = {}) => {
      animationManager.createAnimation(type, centeredParams(target, duration, extra));
    };
    const playTargetImpacts = (delay = 500) => {
      hitTargets.forEach(t => {
        setTimeout(() => {
          animationManager.playHitImpact(t.gridX, t.gridY, 'flash');
        }, delay);
      });
    };

    switch (animationConfig.type) {
      case ANIMATION_TYPES.SPELL_SIGNATURE: {
        const placement = animationConfig.placement || 'target';
        const signatureTargets = placement === 'caster'
          ? [caster]
          : ['area', 'line', 'directional'].includes(placement)
            ? [primaryTarget]
            : affectedTargets;

        signatureTargets.forEach((target) => {
          const targetAngle = Math.atan2(target.gridY - caster.gridY, target.gridX - caster.gridX);
          const extra = {
            fromX: caster.gridX,
            fromY: caster.gridY,
            toX: target.gridX,
            toY: target.gridY,
            variant: animationConfig.variant,
            style: animationConfig.style,
            placement,
            spellName: animationConfig.name,
            length: animationConfig.length,
            thickness: animationConfig.thickness,
            angle: targetAngle
          };

          if (placement === 'line') {
            const wallAngle = targetAngle + Math.PI / 2;
            const halfLength = (animationConfig.length || animationConfig.size || 10) / 2;
            extra.angle = wallAngle;
            extra.fromX = target.gridX - Math.cos(wallAngle) * halfLength;
            extra.fromY = target.gridY - Math.sin(wallAngle) * halfLength;
            extra.toX = target.gridX + Math.cos(wallAngle) * halfLength;
            extra.toY = target.gridY + Math.sin(wallAngle) * halfLength;
          }

          playCentered(
            ANIMATION_TYPES.SPELL_SIGNATURE,
            target,
            animationConfig.duration || 1500,
            extra
          );
        });

        if (['burst', 'curse', 'weapon', 'radiance'].includes(animationConfig.variant)) {
          playTargetImpacts(Math.min(900, (animationConfig.duration || 1500) * 0.55));
        }
        break;
      }

      case ANIMATION_TYPES.MAGIC_MISSILE:
        // Pass all targets to magic missile, let it handle multiple
        animationManager.playMagicMissile(caster.gridX, caster.gridY, targets, colorConfig);
        break;

      case ANIMATION_TYPES.FIREBALL:
        if (targets.length > 0) {
          const centerTarget = targets[0];
          animationManager.playFireball(
            caster.gridX,
            caster.gridY,
            centerTarget.gridX,
            centerTarget.gridY,
            colorConfig,
            animationConfig.radius || 4
          );
          playTargetImpacts(720);
        }
        break;

      case ANIMATION_TYPES.SPELL_CONE:
        animationManager.playSpellCone(
          caster.gridX,
          caster.gridY,
          primaryTarget.gridX,
          primaryTarget.gridY,
          colorConfig,
          animationConfig.size || 5,
          animationConfig.variant
        );
        playTargetImpacts(360);
        break;

      case ANIMATION_TYPES.FEAR_CONE:
        animationManager.createAnimation(ANIMATION_TYPES.FEAR_CONE, {
          fromX: caster.gridX,
          fromY: caster.gridY,
          toX: primaryTarget.gridX,
          toY: primaryTarget.gridY,
          length: animationConfig.size || animationConfig.length || 6,
          duration: animationConfig.duration || 1200,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary
        });
        playTargetImpacts(700);
        break;

      case ANIMATION_TYPES.PRISMATIC_SPRAY:
        animationManager.createAnimation(ANIMATION_TYPES.PRISMATIC_SPRAY, {
          fromX: caster.gridX,
          fromY: caster.gridY,
          toX: primaryTarget.gridX,
          toY: primaryTarget.gridY,
          length: animationConfig.size || animationConfig.length || 12,
          duration: animationConfig.duration || 1400,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary
        });
        playTargetImpacts(820);
        break;

      case ANIMATION_TYPES.EXPLOSION:
      case ANIMATION_TYPES.SPELL_SPHERE:
        // Usually centered on a target or point. Assuming point is first target loc for now if AOE
        if (targets.length > 0) {
          // For fireball, projectile first
          if (animationConfig.projectile) {
            const centerTarget = targets[0];
            animationManager.playSpellProjectile(caster.gridX, caster.gridY, centerTarget.gridX, centerTarget.gridY, colorConfig);
            // Explosion delay
            setTimeout(() => {
              animationManager.playSpellExplosion(centerTarget.gridX, centerTarget.gridY, colorConfig);
              hitTargets.forEach(t => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'));
            }, 400);
          } else {
            targets.forEach(t => {
              animationManager.playSpellExplosion(t.gridX, t.gridY, colorConfig);
            });
          }
        }
        break;

      case ANIMATION_TYPES.PROJECTILE: {
        const projectileCount = Math.max(animationConfig.count || 1, targets.length || 0);
        const projectileTargets = targets.length > 0
          ? Array.from({ length: projectileCount }, (_, i) => targets[i % targets.length])
          : [];

        projectileTargets.forEach((t, projectileIndex) => {
          setTimeout(() => {
            animationManager.playSpellProjectile(caster.gridX, caster.gridY, t.gridX, t.gridY, colorConfig);
          }, projectileIndex * 130);
        });

        hitTargets.forEach(t => {
          setTimeout(() => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'), 420 + projectileCount * 90);
        });
        break;
      }

      case ANIMATION_TYPES.LIGHTNING_BOLT:
        animationManager.playLightningBolt(
          caster.gridX,
          caster.gridY,
          primaryTarget.gridX,
          primaryTarget.gridY,
          colorConfig,
          animationConfig.size || 20
        );
        playTargetImpacts(430);
        break;

      case ANIMATION_TYPES.GLITTER_BURST:
        animationManager.createAnimation(ANIMATION_TYPES.GLITTER_BURST, {
          x: caster.gridX,
          y: caster.gridY,
          angle: Math.atan2(primaryTarget.gridY - caster.gridY, primaryTarget.gridX - caster.gridX),
          radius: animationConfig.radius || animationConfig.size || 3,
          duration: animationConfig.duration || 900,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary
        });
        playTargetImpacts(500);
        break;

      case ANIMATION_TYPES.SPELL_BEAM:
        targets.forEach(t => {
          animationManager.playSpellBeam(caster.gridX, caster.gridY, t.gridX, t.gridY, colorConfig);
          if (t.hit) {
            setTimeout(() => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'), 600);
          }
        });
        break;

      case ANIMATION_TYPES.DISINTEGRATE_RAY:
        targets.forEach(t => {
          animationManager.createAnimation(ANIMATION_TYPES.DISINTEGRATE_RAY, {
            fromX: caster.gridX,
            fromY: caster.gridY,
            toX: t.gridX,
            toY: t.gridY,
            duration: animationConfig.duration || 1000,
            color: colorConfig.primary,
            secondaryColor: colorConfig.secondary
          });
          if (t.hit) {
            setTimeout(() => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'), 620);
          }
        });
        break;

      case ANIMATION_TYPES.ENERGY_BEAM:
        targets.forEach(t => {
          animationManager.createAnimation(ANIMATION_TYPES.ENERGY_BEAM, {
            fromX: caster.gridX,
            fromY: caster.gridY,
            toX: t.gridX,
            toY: t.gridY,
            duration: 750,
            colorConfig
          });
          if (t.hit) {
            setTimeout(() => animationManager.playHitImpact(t.gridX, t.gridY, 'flash'), 560);
          }
        });
        break;

      case ANIMATION_TYPES.CHAIN_BEAM:
        animationManager.playChainBeam(caster.gridX, caster.gridY, targets, colorConfig);
        playTargetImpacts(700);
        break;

      case ANIMATION_TYPES.COUNTERSPELL:
        animationManager.createAnimation(ANIMATION_TYPES.COUNTERSPELL, {
          fromX: caster.gridX,
          fromY: caster.gridY,
          toX: primaryTarget.gridX,
          toY: primaryTarget.gridY,
          duration: animationConfig.duration || 900,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary
        });
        break;

      case ANIMATION_TYPES.DRAIN_BEAM:
        targets.forEach(t => {
          animationManager.playDrainBeam(caster.gridX, caster.gridY, t.gridX, t.gridY, colorConfig);
        });
        playTargetImpacts(560);
        break;

      case ANIMATION_TYPES.ICE_SHARD:
      case ANIMATION_TYPES.ARCANE_ORB:
      case ANIMATION_TYPES.SPECTRAL_HAND:
      case ANIMATION_TYPES.THORN_WHIP:
      case ANIMATION_TYPES.BONE_SPIRIT:
        targets.forEach(t => {
          animationManager.createAnimation(animationConfig.type, {
            fromX: caster.gridX,
            fromY: caster.gridY,
            toX: t.gridX,
            toY: t.gridY,
            duration: animationConfig.type === ANIMATION_TYPES.THORN_WHIP ? 600 : 900,
            color: colorConfig.primary,
            secondaryColor: colorConfig.secondary
          });
        });
        playTargetImpacts(680);
        break;

      case ANIMATION_TYPES.HEALING_PULSE:
      case ANIMATION_TYPES.RESTORATIVE_GLOW:
      case ANIMATION_TYPES.HEALING_PARTICLES:
      case ANIMATION_TYPES.HOLD_PERSON:
      case ANIMATION_TYPES.MIRROR_IMAGE:
      case ANIMATION_TYPES.BLUR_FIELD:
      case ANIMATION_TYPES.HASTE_SURGE:
      case ANIMATION_TYPES.DISPEL_MAGIC:
      case ANIMATION_TYPES.BANISHMENT:
      case ANIMATION_TYPES.POWER_WORD_KILL:
      case ANIMATION_TYPES.TIME_STOP:
      case ANIMATION_TYPES.RESILIENT_SPHERE:
        affectedTargets.forEach(t => {
          playCentered(animationConfig.type, t, animationConfig.duration || 1500, {
            angle: Math.atan2(t.gridY - caster.gridY, t.gridX - caster.gridX)
          });
          if (animationConfig.floatingText) {
            animationManager.playFloatingText(t.gridX, t.gridY, animationConfig.floatingText, colorConfig.primary);
          }
          animationManager.playTokenFlash(t.gridX, t.gridY);
        });
        break;

      case ANIMATION_TYPES.SANCTUARY_SHIELD:
        affectedTargets.forEach(t => playCentered(ANIMATION_TYPES.SANCTUARY_SHIELD, t, 1500));
        break;

      case ANIMATION_TYPES.TELEPORT_FLASH:
        playCentered(ANIMATION_TYPES.TELEPORT_FLASH, caster, 600);
        if (targets.length > 0) {
          targets.forEach(t => playCentered(ANIMATION_TYPES.TELEPORT_FLASH, t, 600));
        }
        break;

      case ANIMATION_TYPES.AURA_SPIN:
      case ANIMATION_TYPES.SPIRIT_GUARDIANS:
        affectedTargets.forEach(t => playCentered(animationConfig.type, t, animationConfig.duration || 2500));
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
          const length = animationConfig.length || animationConfig.size || 12;
          animationManager.playWallRise(t.gridX - length / 2, t.gridY, t.gridX + length / 2, t.gridY, colorConfig);
        });
        break;

      case ANIMATION_TYPES.WALL_OF_FORCE:
        targets.forEach(t => {
          const length = animationConfig.length || animationConfig.size || 10;
          animationManager.createAnimation(ANIMATION_TYPES.WALL_OF_FORCE, {
            fromX: t.gridX - length / 2,
            fromY: t.gridY,
            toX: t.gridX + length / 2,
            toY: t.gridY,
            duration: animationConfig.duration || 1800,
            color: colorConfig.primary,
            secondaryColor: colorConfig.secondary
          });
        });
        break;

      case ANIMATION_TYPES.GROUND_EFFECT:
        affectedTargets.forEach(t => {
          animationManager.playGroundEffect(t.gridX, t.gridY, animationConfig.size || 3, animationConfig.size || 3, colorConfig);
        });
        break;

      case ANIMATION_TYPES.GREASE_SLICK:
      case ANIMATION_TYPES.WEB_TRAP:
      case ANIMATION_TYPES.VINE_GROWTH:
      case ANIMATION_TYPES.FORCECAGE:
      case ANIMATION_TYPES.CLOUD_OF_DAGGERS:
      case ANIMATION_TYPES.BIGBYS_HAND:
      case ANIMATION_TYPES.CONFUSION_FIELD:
      case ANIMATION_TYPES.DARK_TENDRILS:
      case ANIMATION_TYPES.INSECT_SWARM:
      case ANIMATION_TYPES.FAERIE_FIRE:
      case ANIMATION_TYPES.DARKNESS_CLOUD:
      case ANIMATION_TYPES.LIGHTNING_STORM:
      case ANIMATION_TYPES.BLADE_BARRIER:
      case ANIMATION_TYPES.SLEEP_CLOUD:
      case ANIMATION_TYPES.HYPNOTIC_PATTERN:
      case ANIMATION_TYPES.SLOW_FIELD:
      case ANIMATION_TYPES.CLOUDKILL:
        affectedTargets.forEach(t => {
          const areaSize = animationConfig.size || animationConfig.radius || 3;
          const measuredWidth = animationConfig.width || areaSize;
          const measuredHeight = animationConfig.height || areaSize;
          playCentered(animationConfig.type, t, animationConfig.duration || 2500, {
            width: measuredWidth,
            height: measuredHeight,
            radius: animationConfig.radius || Math.max(measuredWidth, measuredHeight) / 2,
            ...(animationConfig.type === ANIMATION_TYPES.BIGBYS_HAND && targets.length > 1
              ? { targetX: targets[1].gridX, targetY: targets[1].gridY }
              : {})
          });
        });
        break;

      case ANIMATION_TYPES.ACID_SPLATTER:
      case ANIMATION_TYPES.ICE_FALL:
      case ANIMATION_TYPES.SHOCKWAVE:
      case ANIMATION_TYPES.DIVINE_PILLAR:
      case ANIMATION_TYPES.MOONBEAM:
      case ANIMATION_TYPES.SACRED_FLAME:
      case ANIMATION_TYPES.RADIANT_NOVA:
      case ANIMATION_TYPES.SUNBURST:
      case ANIMATION_TYPES.NOVA_BLAST:
      case ANIMATION_TYPES.HOLY_BEAM:
      case ANIMATION_TYPES.FAIRY_LIGHTS:
      case ANIMATION_TYPES.SONIC_RIPPLE:
        affectedTargets.forEach(t => playCentered(animationConfig.type, t, animationConfig.duration || 1400));
        playTargetImpacts(620);
        break;

      case ANIMATION_TYPES.SPIRITUAL_WEAPON:
        affectedTargets.forEach(t => playCentered(animationConfig.type, t, animationConfig.duration || 1400, {
          weaponType: animationConfig.weaponType || 'mace'
        }));
        break;

      case ANIMATION_TYPES.METEOR_FALL:
        affectedTargets.forEach(t => playCentered(ANIMATION_TYPES.METEOR_FALL, t, 2000));
        playTargetImpacts(1600);
        break;

      case ANIMATION_TYPES.POLYMORPH:
        affectedTargets.forEach(t => animationManager.playPolymorph(t.gridX, t.gridY, t.size || 1, colorConfig));
        break;

      case ANIMATION_TYPES.WILD_SHAPE:
        affectedTargets.forEach(t => animationManager.playWildShape(t.gridX, t.gridY, t.size || 1, colorConfig));
        break;

      default:
        targets.forEach(t => {
          animationManager.playSpellProjectile(caster.gridX, caster.gridY, t.gridX, t.gridY, colorConfig);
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

    // lastSpellCast is a one-shot event. The AnimationManager owns the
    // scheduled visuals now, so keeping it in state would replay on restore.
    dispatch({ type: 'CLEAR_SPELL_ANIMATION' });

  }, [state.lastSpellCast, animationManager, dispatch]);

  useEffect(() => {
    if (!animationManager) return;

    const activeEffects = state.activeEffects || {};
    const entitiesById = new Map();
    const playerCharacterValues = state.playerCharacters?.values
      ? [...state.playerCharacters.values()]
      : [];
    const visualEntitiesById = new Map();
    [...(state.characters || []), ...(state.enemies || []), ...playerCharacterValues].forEach(entity => {
      if (entity?.id == null) return;
      const key = String(entity.id);
      const previous = visualEntitiesById.get(key) || {};
      visualEntitiesById.set(key, {
        ...previous,
        ...entity,
        gridX: entity.gridX ?? previous.gridX,
        gridY: entity.gridY ?? previous.gridY
      });
    });
    const allVisualEntities = [...visualEntitiesById.values()];
    allVisualEntities.forEach(entity => {
      entitiesById.set(entity.id, entity);
      entitiesById.set(String(entity.id), entity);
    });
    const activeSustainKeys = new Set();

    Object.entries(activeEffects).forEach(([entityId, effects]) => {
      const target = entitiesById.get(entityId);
      if (!target || !Array.isArray(effects)) return;

      effects.forEach((effect, index) => {
        const spellName = effect.spellName || effect.source || effect.name;
        if (!spellName) return;

        const animationConfig = effect.animationConfig || getSpellAnimationConfig({
          ...(effect.spellData && typeof effect.spellData === 'object' ? effect.spellData : {}),
          ...(effect.spell && typeof effect.spell === 'object' ? effect.spell : {}),
          ...effect,
          name: spellName
        });
        if (!animationConfig || !SUSTAINED_SPELL_VISUAL_TYPES.has(animationConfig.type)) return;

        const colorConfig = animationConfig.color || effect.color || { primary: '#9370DB', secondary: '#DDA0DD' };
        const sustainKey = `spell-effect:${entityId}:${effect.id || `${spellName}:${effect.casterId || 'unknown'}:${index}`}`;
        const areaSize = animationConfig.size || animationConfig.radius || effect.radius || 3;
        const width = animationConfig.width || effect.width || areaSize;
        const height = animationConfig.height || effect.height || areaSize;
        const effectPoint = effect.position || effect.center || effect.aoeCenter || {};
        const x = effect.gridX ?? effect.centerX ?? effect.x ?? effectPoint.gridX ?? effectPoint.x ?? target.gridX;
        const y = effect.gridY ?? effect.centerY ?? effect.y ?? effectPoint.gridY ?? effectPoint.y ?? target.gridY;
        const lineLength = animationConfig.length || effect.length || animationConfig.size || effect.size || width || 10;
        const isWallEffect = animationConfig.type === ANIMATION_TYPES.WALL_RISE
          || animationConfig.type === ANIMATION_TYPES.WALL_OF_FORCE
          || (animationConfig.type === ANIMATION_TYPES.SPELL_SIGNATURE && animationConfig.placement === 'line');
        const sustainedParams = {
          x,
          y,
          width,
          height,
          radius: animationConfig.radius || effect.radius || Math.max(width, height) / 2,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary,
          colorConfig,
          weaponType: animationConfig.weaponType,
          variant: animationConfig.variant,
          style: animationConfig.style,
          placement: animationConfig.placement,
          spellName,
          length: animationConfig.length,
          thickness: animationConfig.thickness,
          loopDuration: getSustainedLoopDuration(animationConfig.type),
          persistent: true
        };

        if (isWallEffect) {
          sustainedParams.fromX = effect.fromX ?? effect.startX ?? effectPoint.fromX ?? x - lineLength / 2;
          sustainedParams.fromY = effect.fromY ?? effect.startY ?? effectPoint.fromY ?? y;
          sustainedParams.toX = effect.toX ?? effect.endX ?? effectPoint.toX ?? x + lineLength / 2;
          sustainedParams.toY = effect.toY ?? effect.endY ?? effectPoint.toY ?? y;
        }

        activeSustainKeys.add(sustainKey);
        animationManager.createOrUpdateSustainedAnimation(sustainKey, animationConfig.type, sustainedParams);
      });
    });

    const uniqueVisualEntities = allVisualEntities;
    uniqueVisualEntities.forEach((entity) => {
      const conditions = new Set((entity.conditions || []).map(condition => String(condition).toLowerCase()));
      const persistentAbilities = [];
      if (entity.rageActive || conditions.has('raging')) persistentAbilities.push('rage');
      if (conditions.has('dodging') || conditions.has('patient defense')) persistentAbilities.push('patient-defense');
      if (conditions.has('countercharm')) persistentAbilities.push('countercharm');
      if (entity.isWildShaped || entity.wildShapeActive || entity.shapeshift?.active) persistentAbilities.push('wild-shape');
      if ((entity.arcaneWard?.current || entity.arcaneWardHp || 0) > 0) persistentAbilities.push('arcane-ward');

      persistentAbilities.forEach((abilityId) => {
        const config = getClassAbilityAnimation(abilityId);
        if (!config || entity.gridX == null || entity.gridY == null) return;
        const sustainKey = `class-state:${entity.id}:${abilityId}`;
        activeSustainKeys.add(sustainKey);
        animationManager.createOrUpdateSustainedAnimation(sustainKey, ANIMATION_TYPES.CLASS_ABILITY, {
          x: entity.gridX,
          y: entity.gridY,
          abilityId,
          className: config.className,
          color: config.primary,
          secondaryColor: config.secondary,
          radius: config.radius,
          duration: config.duration,
          loopDuration: 2400,
          persistent: true
        });
      });
    });

    animationManager.retainSustainedAnimations(activeSustainKeys);
  }, [state.activeEffects, state.playerCharacters, state.characters, state.enemies, animationManager]);

  // Input Handling Hook
  const {
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleContextMenu,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    isDragOver,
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
    allDoors,
    setHoveredFloorItem
  });

  // Handle context menu actions
  const handleContextMenuAction = (action, entity, data) => {
    // Get current network role from state
    const currentRole = state.network?.currentRole || ROLES.GAMEMASTER; // Default to GM if not connected

    switch (action) {
      case 'open-character-sheet':
        // Check if it's a player character or monster
        const isPlayer = state.playerCharacters?.has(entity.id) || state.characters?.some(c => c.id === entity.id && c.isPlayer);

        if (isPlayer) {
          dispatch({
            type: 'OPEN_PC_SHEET',
            payload: { characterId: entity.id, initialTab: 'details' }
          });
        } else {
          // Find full enemy data
          const fullEnemy = state.enemies?.find(e => e.id === entity.id);

          if (fullEnemy) {
            let template, instance;

            if (fullEnemy.template) {
              template = fullEnemy.template;
              instance = fullEnemy.instance || createEntityInstance(template.id, template);
            } else {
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

            dispatch({
              type: 'OPEN_CHARACTER_SHEET',
              payload: {
                instanceId: instance.id,
                templateId: template.id,
                position: { x: window.innerWidth / 2 - 400, y: 100 }
              }
            });
          }
        }
        setContextMenu(null);
        break;

      case 'remove':
        // Only Gamemasters can remove tokens
        if (!canPerformAction(currentRole, 'move_token')) {
          console.log('[Context Menu] Permission denied for remove. Role:', currentRole);
          setContextMenu(null);
          return;
        }
        removeCharacter(entity.id);
        setContextMenu(null);
        break;

      case 'bigger':
        // Only Gamemasters OR owners can change token sizes
        if (!canPerformAction(currentRole, 'move_token', entity)) {
          console.log('[Context Menu] Permission denied for bigger. Role:', currentRole);
          setContextMenu(null);
          return;
        }
        // Get current size and find next bigger size
        const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
        const normalizedSize = normalizeSizeToCode(entity.size);
        const currentIndex = sizeOrder.indexOf(normalizedSize);
        if (currentIndex >= 0 && currentIndex < sizeOrder.length - 1) {
          const newSize = sizeOrder[currentIndex + 1];
          dispatch({ type: 'CHANGE_TOKEN_SIZE', payload: { entityId: entity.id, newSize } });
        }
        setContextMenu(null);
        break;

      case 'smaller':
        // Only Gamemasters OR owners can change token sizes
        if (!canPerformAction(currentRole, 'move_token', entity)) {
          console.log('[Context Menu] Permission denied for smaller. Role:', currentRole);
          setContextMenu(null);
          return;
        }
        // Get current size and find next smaller size
        const sizeOrderSmaller = ['T', 'S', 'M', 'L', 'H', 'G'];
        const normalizedSizeSmaller = normalizeSizeToCode(entity.size);
        const currentIndexSmaller = sizeOrderSmaller.indexOf(normalizedSizeSmaller);
        if (currentIndexSmaller > 0) {
          const newSize = sizeOrderSmaller[currentIndexSmaller - 1];
          dispatch({ type: 'CHANGE_TOKEN_SIZE', payload: { entityId: entity.id, newSize } });
        }
        setContextMenu(null);
        break;

      case 'add-to-combat':
        // Only Gamemasters can control combat
        if (!canPerformAction(currentRole, 'control_combat')) {
          console.log('[Context Menu] Permission denied for add-to-combat. Role:', currentRole);
          setContextMenu(null);
          return;
        }
        dispatch({ type: 'ADD_TO_COMBAT', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      case 'remove-from-combat':
        // Only Gamemasters can control combat
        if (!canPerformAction(currentRole, 'control_combat')) {
          console.log('[Context Menu] Permission denied for remove-from-combat. Role:', currentRole);
          setContextMenu(null);
          return;
        }
        dispatch({ type: 'REMOVE_FROM_COMBAT', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      case 'rotate':
        // Anyone who can move the token can rotate it
        if (!canPerformAction(currentRole, 'move_token', entity)) {
          console.log('[Context Menu] Permission denied for rotate. Role:', currentRole);
          return;
        }
        dispatch({ type: 'SET_TOKEN_ROTATION', payload: { entityId: entity.id, rotation: data } });
        break;

      // ── Merchant Barter System ──────────────────────────────────
      case 'mark-as-merchant':
        dispatch({ type: 'OPEN_MERCHANT_CONFIG', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      case 'edit-merchant':
        dispatch({ type: 'OPEN_MERCHANT_CONFIG', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      case 'open-barter': {
        // Pick the bartering PC. PC tokens carry the PC sheet's id as their
        // entity id (useGameBoardInput.js: characterTokenId = charData.id || …),
        // so a token's id is a direct key into state.playerCharacters.
        //
        // Critically, the merchant token itself may also be a PC (e.g. a player
        // marked their own token as a merchant), so its id can match a PC entry.
        // We must exclude entity.id from candidates or the popup ends up
        // bartering the merchant with itself.
        const merchantId = entity.id;
        const selectedId = state.selectedChar?.id;
        const activeId = state.activeCharacterId;
        const allPcIds = state.playerCharacters ? Array.from(state.playerCharacters.keys()) : [];
        const firstNonMerchantId = allPcIds.find(id => id !== merchantId);

        const candidates = [selectedId, activeId, firstNonMerchantId].filter(Boolean);
        const playerCharacterId = candidates.find(id =>
          id !== merchantId && state.playerCharacters?.has?.(id)
        );

        if (playerCharacterId) {
          dispatch({
            type: 'OPEN_BARTER_SESSION',
            payload: { merchantEntityId: merchantId, playerCharacterId }
          });
        } else {
          console.warn('[open-barter] No player character available to barter with', {
            merchantId, selectedId, activeId, allPcIds
          });
        }
        setContextMenu(null);
        break;
      }

      case 'remove-merchant':
        dispatch({ type: 'REMOVE_TOKEN_MERCHANT', payload: { entityId: entity.id } });
        setContextMenu(null);
        break;

      default:
        setContextMenu(null);
        break;
    }
  };

  const handleFloorItemAction = (action, cache, actionData) => {
    switch (action) {
      case 'pickup':
        // Pick up a single item from a cache
        if (state.selectedChar && actionData?.itemId) {
          dispatch({
            type: 'PICKUP_FLOOR_ITEM',
            payload: {
              cacheId: cache.id,
              itemId: actionData.itemId,
              characterId: state.selectedChar.id
            }
          });
        } else if (state.selectedChar && cache.items?.length === 1) {
          // Single item cache — auto-pick the only item
          dispatch({
            type: 'PICKUP_FLOOR_ITEM',
            payload: {
              cacheId: cache.id,
              itemId: cache.items[0].id,
              characterId: state.selectedChar.id
            }
          });
        } else {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: 'Select a character to pick up this item.',
              type: 'system',
              timestamp: Date.now()
            }
          });
        }
        break;
      case 'lootAll':
        if (state.selectedChar) {
          dispatch({
            type: 'PICKUP_ALL_FLOOR_ITEMS',
            payload: {
              cacheId: cache.id,
              characterId: state.selectedChar.id
            }
          });
        } else {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: 'Select a character to loot all items.',
              type: 'system',
              timestamp: Date.now()
            }
          });
        }
        break;
      case 'removeItem':
        dispatch({
          type: 'REMOVE_FLOOR_ITEM',
          payload: { cacheId: cache.id, itemId: actionData?.itemId }
        });
        break;
      case 'removeCache':
        dispatch({
          type: 'REMOVE_FLOOR_CACHE',
          payload: { cacheId: cache.id }
        });
        break;
      case 'rename':
        if (actionData?.name) {
          dispatch({
            type: 'RENAME_FLOOR_CACHE',
            payload: { cacheId: cache.id, name: actionData.name }
          });
        }
        break;
      case 'toggleVisibility':
        dispatch({
          type: 'TOGGLE_CACHE_VISIBILITY',
          payload: { cacheId: cache.id }
        });
        break;
      case 'toggleItemVisibility':
        dispatch({
          type: 'TOGGLE_ITEM_VISIBILITY',
          payload: { cacheId: cache.id, itemId: actionData?.itemId }
        });
        break;
      case 'setSkillCheck':
        dispatch({
          type: 'SET_CACHE_SKILL_CHECK',
          payload: { cacheId: cache.id, skillCheck: actionData?.skillCheck || null }
        });
        break;
      case 'reorder':
        dispatch({
          type: 'REORDER_CACHE_ITEMS',
          payload: { cacheId: cache.id, fromIndex: actionData?.fromIndex, toIndex: actionData?.toIndex }
        });
        break;
      default:
        break;
    }
    // Clear the hovered floor item tooltip immediately
    setHoveredFloorItem(null);
    setContextMenu(null);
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
        expCtx.save();
        expCtx.setTransform(1, 0, 0, 1, 0, 0);
        expCtx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height,
          0, 0, expCanvas.width, expCanvas.height);
        expCtx.restore();

        const dpr = window.devicePixelRatio || 1;
        expCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }, [state.gridConfiguration]);

  // Preload morphed maps when zones become active
  useEffect(() => {
    const activeMorphZones = state.levelsPanel?.activeMorphZones || {};
    const buildingEntryZones = state.mapZones?.buildingEntryZones || [];

    const activeZoneCount = Object.keys(activeMorphZones).length;
    if (activeZoneCount > 0) {
      console.log(`[Building Entry] ${activeZoneCount} active morph zone(s), checking for maps to load...`);
    }

    // Preload maps for all active zones
    Object.keys(activeMorphZones).forEach(zoneId => {
      const zone = buildingEntryZones.find(z => z._id === zoneId);
      if (!zone) {
        console.warn(`[Building Entry] Zone ${zoneId} not found in buildingEntryZones`);
        return;
      }
      if (!zone.targetMap) {
        console.warn(`[Building Entry] Zone ${zone.name || zoneId} has no targetMap`);
        return;
      }

      // Skip if already loaded
      if (loadedMorphMaps[zone.targetMap]) {
        console.log(`[Building Entry] Map already loaded: ${zone.targetMap}`);
        return;
      }

      console.log(`[Building Entry] Loading roof-off map: ${zone.targetMap}`);

      // Load the roof-off map using normalized path
      const img = new Image();
      const normalizedPath = normalizePathForRenderer(zone.targetMap);
      img.src = normalizedPath;

      img.onload = () => {
        setLoadedMorphMaps(prev => ({ ...prev, [zone.targetMap]: img }));
        console.log(`[Building Entry] Successfully loaded roof-off map: ${zone.targetMap}`);
      };

      img.onerror = (e) => {
        console.error(`[Building Entry] Failed to load roof-off map: ${zone.targetMap}`, e);
        console.log(`[Building Entry] Normalized path used: ${normalizedPath}`);
      };
    });
  }, [state.levelsPanel?.activeMorphZones, state.mapZones?.buildingEntryZones, loadedMorphMaps]);

  useEffect(() => {
    const imagesToLoad = [...state.characters, ...state.enemies].reduce((acc, entity) => {
      const portraitPath = entity.portraitPath || entity.image || entity.tokenPath;
      if (portraitPath && !loadedImages[portraitPath]) {
        acc[portraitPath] = { path: portraitPath, entity };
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
  const getBaseMovementSquares = (entity) => {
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

  const getMovementSquares = (entity) => {
    const baseSquares = getBaseMovementSquares(entity);
    const deployment = state.gauntletState?.deployment;
    if (deployment?.active && entity?.isPlayer) {
      return deployment.moved?.[entity.id]
        ? 0
        : Math.floor((deployment.maxFeet || 30) / 5);
    }
    const adventureExplorationActive = state.adventureModeActive &&
      state.adventureState?.step === 'active' &&
      state.combatState !== 'active' &&
      state.combatState !== 'rolling_initiative';
    const usesTurnMovementLimits = entity?.isPlayer && (state.gauntletModeActive || adventureExplorationActive);

    if (!usesTurnMovementLimits || state.turnState?.characterId !== entity?.id) {
      return baseSquares;
    }

    const baseFeet = baseSquares * 5;
    const movementMax = state.turnState?.movementMax ?? baseFeet;
    const movementUsed = state.turnState?.movementUsed || 0;
    return Math.max(0, Math.floor((movementMax - movementUsed) / 5));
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

        // Get token dimensions using imported function
        const sizeOccupation = getSizeSpaceOccupation(movingChar.size);
        const tokenWidth = sizeOccupation.width || 1;
        const tokenHeight = sizeOccupation.height || 1;

        // Use the appropriate reachable cells function based on token size
        let reachable;
        if (tokenWidth === 1 && tokenHeight === 1) {
          // Standard function for single-square tokens
          reachable = getReachableCells(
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
            state.gridConfiguration,
            tokenWidth,
            tokenHeight
          );
        } else {
          // Large token function for multi-square tokens
          reachable = getReachableCellsForLargeToken(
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
            state.gridConfiguration,
            tokenWidth,
            tokenHeight
          );
        }

        setReachableCells(reachable);

        // Calculate dash range (double movement) for orange overlay
        if (isDashing) {
          let dashReachable;
          if (tokenWidth === 1 && tokenHeight === 1) {
            dashReachable = getReachableCells(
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
              state.gridConfiguration,
              tokenWidth,
              tokenHeight
            );
          } else {
            dashReachable = getReachableCellsForLargeToken(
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
              state.gridConfiguration,
              tokenWidth,
              tokenHeight
            );
          }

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

      // Get token dimensions using imported function
      const sizeOccupation = getSizeSpaceOccupation(state.selectedChar.size);
      const tokenWidth = sizeOccupation.width || 1;
      const tokenHeight = sizeOccupation.height || 1;

      // Use the appropriate reachable cells function based on token size
      let reachable;
      if (tokenWidth === 1 && tokenHeight === 1) {
        // Standard function for single-square tokens
        reachable = getReachableCells(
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
          state.gridConfiguration,
          tokenWidth,
          tokenHeight
        );
      } else {
        // Large token function for multi-square tokens
        reachable = getReachableCellsForLargeToken(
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
          state.gridConfiguration,
          tokenWidth,
          tokenHeight
        );
      }

      setReachableCells(reachable);

      // Calculate dash range (double movement) for orange overlay
      if (isDashing) {
        let dashReachable;
        if (tokenWidth === 1 && tokenHeight === 1) {
          dashReachable = getReachableCells(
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
            state.gridConfiguration,
            tokenWidth,
            tokenHeight
          );
        } else {
          dashReachable = getReachableCellsForLargeToken(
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
            state.gridConfiguration,
            tokenWidth,
            tokenHeight
          );
        }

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
  }, [state.selectedChar, state.movementMode, state.characters, allWalls, state.gridConfiguration, state.gridSize, state.gridOffsetX, state.gridOffsetY, state.mapDataDimensions, state.settings.physicalGridSize, state.turnState, state.gauntletModeActive, state.adventureModeActive, state.adventureState?.step, state.combatState, isDashing]);

  // Sync weather effects with WeatherEffectsManager (multi-effect mode)
  useEffect(() => {
    if (!weatherManager) return;

    // Sync multi-effect state
    if (state.weatherEffects) {
      Object.entries(state.weatherEffects).forEach(([effectType, settings]) => {
        if (settings.enabled) {
          weatherManager.enableEffect(effectType, {
            intensity: settings.intensity,
            scale: settings.scale,
            perspective: settings.perspective
          });
        } else {
          weatherManager.disableEffect(effectType);
        }
      });
    }
  }, [state.weatherEffects, weatherManager]);

  // Sync walls with weather manager for animal collision
  useEffect(() => {
    if (!weatherManager) return;
    weatherManager.setWalls(state.mapWalls);
  }, [state.mapWalls, weatherManager]);

  // Sync time of day with TimeOfDayManager
  useEffect(() => {
    if (!timeOfDayManager) return;

    if (state.timeOfDay) {
      timeOfDayManager.setPreset(state.timeOfDay.preset, false);
      timeOfDayManager.setCustomDarkness(state.timeOfDay.customDarkness || 0);
      timeOfDayManager.setEnabled(state.timeOfDay.enabled !== false);
    }
  }, [state.timeOfDay, timeOfDayManager]);

  // Update weather manager viewport on resize
  useEffect(() => {
    if (!weatherManager || !canvasRef.current) return;

    const canvas = canvasRef.current;
    weatherManager.setViewport(canvas.width, canvas.height);
    if (timeOfDayManager) {
      timeOfDayManager.setViewport(canvas.width, canvas.height);
    }
  }, [state.gridSize, state.mapDataDimensions, weatherManager, timeOfDayManager]);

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

  // Fog of war recalculation when remote tokens move (triggered by fogRecalcTrigger)
  useEffect(() => {
    if (!state.settings.fogOfWarEnabled) return;
    if (!state.fogRecalcTrigger) return;

    // Build a temporary state that includes remote drag positions for accurate vision
    let tempState = state;
    if (state.remoteDragState && Object.keys(state.remoteDragState).length > 0) {
      tempState = {
        ...state,
        characters: state.characters.map(char => {
          const dragInfo = state.remoteDragState[char.id];
          return dragInfo ? { ...char, gridX: dragInfo.gridX, gridY: dragInfo.gridY } : char;
        }),
        enemies: state.enemies.map(enemy => {
          const dragInfo = state.remoteDragState[enemy.id];
          return dragInfo ? { ...enemy, gridX: dragInfo.gridX, gridY: dragInfo.gridY } : enemy;
        })
      };
    }

    if (state.visionSystem === 'realtime_vision') {
      const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(tempState, true);
      updateFogOfWar(visionData);
    } else {
      const fowData = fowManagerRef.current.calculateFogOfWar(tempState, state.visionSystem, true);
      updateFogOfWar(fowData);
    }
  }, [state.fogRecalcTrigger]);

  // Vision update during drag - per_square mode (updates when entering new grid square)
  useEffect(() => {
    if (!state.settings.fogOfWarEnabled) return;
    if (state.settings.visionUpdateMode !== 'per_square') return;
    if (!isDragging || !draggedCharacter || !dragCurrentPos) return;

    const { offsetX, offsetY } = getEffectiveGridOffsets();
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
    const gridX = Math.floor((dragCurrentPos.worldX - offsetX) / gridSize);
    const gridY = Math.floor((dragCurrentPos.worldY - offsetY) / gridSize);

    // LAYER 3 OPTIMIZATION: Skip vision updates when drag position is blocked by a wall
    // This prevents expensive vision calculations when dragging through walls
    const isPathBlocked = isStraightLineBlocked(
      draggedCharacter.gridX,
      draggedCharacter.gridY,
      gridX,
      gridY,
      allWalls,
      gridSize,
      offsetX,
      offsetY,
      state.mapDataDimensions,
      state.settings.physicalGridSize === 'freegrid',
      canvasRef.current,
      state.gridConfiguration
    );

    if (isPathBlocked) {
      return; // Skip vision update - token can't actually be at this position
    }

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

    // Calculate grid position for wall check (rounded for this check)
    const checkGridX = Math.round((dragCurrentPos.worldX - offsetX) / gridSize);
    const checkGridY = Math.round((dragCurrentPos.worldY - offsetY) / gridSize);

    // LAYER 3 OPTIMIZATION: Skip vision updates when drag position is blocked by a wall
    // This prevents expensive vision calculations when dragging through walls
    const isPathBlocked = isStraightLineBlocked(
      draggedCharacter.gridX,
      draggedCharacter.gridY,
      checkGridX,
      checkGridY,
      allWalls,
      gridSize,
      offsetX,
      offsetY,
      state.mapDataDimensions,
      state.settings.physicalGridSize === 'freegrid',
      canvasRef.current,
      state.gridConfiguration
    );

    if (isPathBlocked) {
      return; // Skip vision update - token can't actually be at this position
    }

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
      const currentTime = Date.now();

      // CRITICAL: Read state from ref to get the LATEST values
      // This prevents stale closure issues when tokens cause frequent state updates
      const currentState = stateRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // CRITICAL FIX: Reset transform matrix to identity before each frame
      // This prevents lingering transforms from previous frames when save/restore gets unbalanced
      const dpr = Number(canvas.__vttDevicePixelRatio) || window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (currentState.settings.fogOfWarEnabled) {
        drawFogOfWar(ctx, currentState, canvasRef, explorationCanvasRef, fogCacheRef);
      }

      // --- Morph fade transitions ---
      const activeMorphZones = currentState.levelsPanel?.activeMorphZones || {};
      const MORPH_FADE_MS = 500;
      const now = performance.now();
      const transitions = morphTransitionsRef.current;

      // Start fade-in for newly active zones
      Object.keys(activeMorphZones).forEach(id => {
        if (!transitions[id] || transitions[id].direction !== 'in') {
          transitions[id] = { opacity: transitions[id]?.opacity || 0, direction: 'in', startTime: now, startOpacity: transitions[id]?.opacity || 0 };
        }
      });
      // Start fade-out for zones no longer active
      Object.keys(transitions).forEach(id => {
        if (!activeMorphZones[id] && transitions[id].direction !== 'out') {
          transitions[id] = { opacity: transitions[id].opacity, direction: 'out', startTime: now, startOpacity: transitions[id].opacity };
        }
      });
      // Update opacity values
      Object.keys(transitions).forEach(id => {
        const t = transitions[id];
        const elapsed = now - t.startTime;
        const progress = Math.min(elapsed / MORPH_FADE_MS, 1);
        if (t.direction === 'in') {
          t.opacity = t.startOpacity + (1 - t.startOpacity) * progress;
        } else {
          t.opacity = t.startOpacity * (1 - progress);
        }
        // Clean up completed fade-outs
        if (t.direction === 'out' && t.opacity <= 0) {
          delete transitions[id];
        }
      });

      // Draw morphed map regions FIRST (before grid/walls so they render on top)
      if (Object.keys(transitions).length > 0) {
        drawMorphedMapRegions(ctx, currentState, loadedMorphMaps, transitions);
      }

      drawGrid(ctx, currentState, canvasRef);
      if (currentState.settings.showMapWalls) {
        drawWalls(ctx, currentState, canvasRef, videoRef);
      }
      drawDoors(ctx, currentState, canvasRef, videoRef, doorIcons);

      // Draw custom walls (from wall drawing tool)
      if (currentState.customWalls && currentState.customWalls.length > 0) {
        drawCustomWalls(ctx, currentState, canvasRef);
      }

      // Draw zones (spawn zones, no-touch zones) when in debug mode
      drawZones(ctx, currentState);

      // Draw Levels Panel zones (building entry trigger zones and previews)
      // This works independently of debug mode
      drawLevelsPanelZones(ctx, currentState);

      // Show movement range when movement mode is active
      if (currentState.movementMode?.active && currentState.movementMode.characterId) {
        const movingChar = currentState.characters.find(c => c.id === currentState.movementMode.characterId);
        if (movingChar) {
          drawMovementRange(ctx, currentState, movingChar, reachableCells);
        }
      }

      // Show targeting range when targeting mode is active
      if (currentState.targetingMode?.active && currentState.targetingMode.characterId) {
        const attacker = currentState.characters.find(c => c.id === currentState.targetingMode.characterId);
        if (attacker) {
          drawTargetingRange(ctx, currentState, attacker, currentState.targetingMode.range, currentState.targetingMode.attackType);
          if (!currentState.spellCastingState?.active) {
            // Spell targeting has its own selected-token-only marker pass.
            drawTargetHighlighting(ctx, currentState, attacker);
          }
        }
      }

      if (currentState.showMovementGrid && currentState.selectedChar) {
        drawMovementRange(ctx, currentState, currentState.selectedChar, reachableCells);
      }

      if (currentState.settings.showLegalMoves && currentState.selectedChar) {
        // In turn-based modes, hide legal moves only after all movement is spent.
        let shouldShowLegalMoves = true;
        const adventureExplorationActive = currentState.adventureModeActive &&
          currentState.adventureState?.step === 'active' &&
          currentState.combatState !== 'active' &&
          currentState.combatState !== 'rolling_initiative';
        if (currentState.gauntletModeActive || adventureExplorationActive) {
          const charSpeed = typeof currentState.selectedChar.speed === 'object'
            ? (currentState.selectedChar.speed?.walk || 30)
            : (currentState.selectedChar.speed || 30);
          const movementMax = currentState.turnState?.movementMax ?? charSpeed;
          const movementUsed = currentState.turnState?.movementUsed || 0;

          if (movementMax - movementUsed <= 0) {
            shouldShowLegalMoves = false;
          }
        }

        if (shouldShowLegalMoves) {
          drawLegalMovesOverlay(ctx, currentState, reachableCells);
          // Draw dash movement overlay (orange) on top of normal movement (green)
          if (dashReachableCells.size > 0) {
            drawDashMovesOverlay(ctx, currentState, dashReachableCells);
          }
        }
      }

      if (currentPath && !currentState.settings.dragRulerEnabled) {
        drawPath(ctx, currentState, currentPath);
      }

      // Always draw regular characters
      drawCharacters(ctx, currentState, canvasRef, loadedImages, isDragging, draggedCharacter, frameRotationRef.current, animationManager);

      // Draw remote drag ghost tokens (tokens being dragged by other network players)
      if (currentState.remoteDragState && Object.keys(currentState.remoteDragState).length > 0) {
        const gridSize = currentState.gridConfiguration?.gridCellSize || currentState.gridSize;
        const gridOffsetX = currentState.gridConfiguration?.gridOffsetX || currentState.gridOffsetX;
        const gridOffsetY = currentState.gridConfiguration?.gridOffsetY || currentState.gridOffsetY;

        ctx.save();
        ctx.translate(currentState.panOffsetX, currentState.panOffsetY);
        ctx.scale(currentState.zoomScale, currentState.zoomScale);

        Object.entries(currentState.remoteDragState).forEach(([tokenId, dragInfo]) => {
          // Find the entity being dragged
          const entity = currentState.characters.find(c => c.id === tokenId) ||
                         currentState.enemies.find(e => e.id === tokenId);
          if (!entity) return;

          const centerX = gridOffsetX + dragInfo.gridX * gridSize + gridSize / 2;
          const centerY = gridOffsetY + dragInfo.gridY * gridSize + gridSize / 2;
          const radius = gridSize * 0.4;

          // Draw semi-transparent ghost at drag position
          ctx.globalAlpha = 0.5;

          // Draw the token image if available
          const portrait = loadedImages[entity.portraitPath];
          if (portrait) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(portrait, centerX - radius, centerY - radius, radius * 2, radius * 2);
            ctx.restore();
          } else {
            // Fallback: colored circle
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.fillStyle = entity.themeColor || (entity.isPlayer ? '#4A90E2' : '#FF0000');
            ctx.fill();
          }

          // Draw a dashed ring around the ghost
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius + 2, 0, Math.PI * 2);
          ctx.strokeStyle = entity.isPlayer ? '#4A90E2' : '#FF4444';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.globalAlpha = 1.0;
        });

        ctx.restore();
      }

      // Draw spell target highlighting when spell targeting is active
      if (currentState.spellCastingState?.active && currentState.spellCastingState?.caster) {
        const spellIntent = currentState.spellCastingState.spellIntent || 'damage';
        const selectedTargetIds = (currentState.spellCastingState.selectedTargets || []).map(t => typeof t === 'string' ? t : t.id);
        drawSpellTargetHighlighting(
          ctx,
          currentState,
          currentState.spellCastingState.caster,
          spellIntent,
          selectedTargetIds
        );
      }

      // Draw dummy tokens on top when mode is enabled
      if (currentState.dummyTokenMode) {
        drawDummyTokens(ctx, currentState, currentState.panOffsetX, currentState.panOffsetY, currentState.zoomScale, loadedImages);
      }

      // Draw pending AI movement paths for dummy tokens
      if (currentState.pendingAIMoves && Object.keys(currentState.pendingAIMoves).length > 0) {
        drawPendingAIMoves(ctx, currentState, currentState.panOffsetX, currentState.panOffsetY, currentState.zoomScale);
      }

      if (hoveredCell && currentState.selectedChar) {
        drawHoveredCell(ctx, currentState, canvasRef, hoveredCell);
      }

      if (isDragging && draggedCharacter && dragCurrentPos) {
        let drawPos = dragCurrentPos;
        const dragStyle = currentState.settings.playerDragStyle || 'classic';

        // Apply string/physics interpolation for these styles
        if (['spring', 'inertia', 'heavy'].includes(dragStyle)) {
          if (!springPosRef.current) {
            springPosRef.current = { ...dragCurrentPos };
          } else {
            let stiffness = 0.35; // Default spring
            if (dragStyle === 'inertia') stiffness = 0.10; // Slippery slow catchup
            if (dragStyle === 'heavy') stiffness = 0.08; // Very slow catchup

            // Interpolate towards target
            const dx = dragCurrentPos.worldX - springPosRef.current.worldX;
            const dy = dragCurrentPos.worldY - springPosRef.current.worldY;
            springPosRef.current.worldX += dx * stiffness;
            springPosRef.current.worldY += dy * stiffness;

            // Keep gridX/Y updated
            springPosRef.current.gridX = dragCurrentPos.gridX;
            springPosRef.current.gridY = dragCurrentPos.gridY;
          }
          drawPos = springPosRef.current;
        } else {
          springPosRef.current = null;
        }

        // Handle Ghost Trail
        if (dragStyle === 'ghost') {
          ghostTrailRef.current.push({ ...drawPos, timestamp: Date.now() });
          // Keep only recent trail points (e.g. last 15) and clean up old ones
          const now = Date.now();
          ghostTrailRef.current = ghostTrailRef.current.filter(p => now - p.timestamp < 600);
        } else {
          ghostTrailRef.current = [];
        }

        if (currentState.settings.dragRulerEnabled && dragStartPos) {
          drawDragRuler(ctx, currentState, canvasRef, dragStartPos, drawPos, draggedCharacter);
        }
        drawDraggingCharacter(ctx, currentState, draggedCharacter, drawPos, loadedImages, frameRotationRef.current, animationManager, isDragOutsideRange, ghostTrailRef.current);
      } else {
        springPosRef.current = null;
        ghostTrailRef.current = [];
      }

      // Draw Spell Templates (Targeting Mode)
      drawSpellTemplate(ctx, currentState, canvasRef);

      // Draw floor items on the ground (skip in Gauntlet mode - TutorialFightManager uses React-based GroundItemsLayer)
      if (!currentState.gauntletModeActive) {
        drawFloorItems(ctx, currentState);
      }

      // Draw floor item tooltip if one is being long-pressed
      if (hoveredFloorItem) {
        drawFloorItemTooltip(ctx, currentState, hoveredFloorItem);
      }

      // Draw Monster AI Suggestion Previews
      if (currentState.monsterSuggestionState?.active) {
        drawMonsterSuggestionPreview(ctx, currentState);
      }

      // Render animations (apply zoom and pan transformations)
      const effectiveGridSize = currentState.gridConfiguration?.gridCellSize || currentState.gridSize;
      const effectiveGridOffsetX = currentState.gridConfiguration?.gridOffsetX || currentState.gridOffsetX;
      const effectiveGridOffsetY = currentState.gridConfiguration?.gridOffsetY || currentState.gridOffsetY;

      ctx.save();
      ctx.translate(currentState.panOffsetX, currentState.panOffsetY);
      ctx.scale(currentState.zoomScale, currentState.zoomScale);

      // Draw animations on top
      animationManager.update(currentTime);
      animationManager.render(ctx, effectiveGridSize, effectiveGridOffsetX, effectiveGridOffsetY);

      // Draw time of day lighting overlay
      if (timeOfDayManager) {
        timeOfDayManager.update(currentTime);
        timeOfDayManager.render(ctx);
      }

      // Draw weather effects on top (before UI elements like HUDs)
      if (weatherManager) {
        // Use multi-effect update/render if available
        if (weatherManager.activeEffects && weatherManager.activeEffects.size > 0) {
          weatherManager.updateAllEffects(currentTime);
          weatherManager.renderAllEffects(ctx, effectiveGridSize, effectiveGridOffsetX, effectiveGridOffsetY);
        } else {
          // Fall back to legacy single-effect mode
          weatherManager.update(currentTime);
          weatherManager.render(ctx, effectiveGridSize, effectiveGridOffsetX, effectiveGridOffsetY);
        }
      }
      ctx.restore();

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [state, hoveredCell, hoveredFloorItem, isDragging, draggedCharacter, dragCurrentPos, reachableCells, currentPath, loadedImages, doorIcons]);


  return (
    <div
      className="game-board"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div
        className="battlemap-container"
        style={{
          transform: `rotate(${state.battlemapRotation}deg)`,
          transition: 'transform 0.5s ease'
        }}
      >
        {/* Conditional rendering: static image or video based on file extension */}
        {(() => {
          const mapPath = getMapVideoPath(state.selectedMap);
          const lowerPath = mapPath ? mapPath.toLowerCase() : '';
          const isDataImage = lowerPath.startsWith('data:image/');
          const isStaticImage = isDataImage
            || lowerPath.match(/\.(webp|jpg|jpeg|png|gif)(?:\?.*)?$/) !== null;

          // Calculate explicit map dimensions from grid configuration
          // This ensures the map image uses the EXACT same positioning as the canvas overlay
          const gc = state.gridConfiguration;
          const sf = gc?.scaleFactorX || 1;
          const mpw = gc?.mapPixelWidth || 1920;
          const mph = gc?.mapPixelHeight || 1080;
          const renderedW = sf * mpw;
          const renderedH = sf * mph;
          const offsetX = gc?.gridOffsetX ?? 0;
          const offsetY = gc?.gridOffsetY ?? 0;

          // Ensure image and video scaling matches Canvas scaling exactly.
          // Canvas does: ctx.translate(pan); ctx.scale(zoom); ctx.moveTo(offsetX + x * gridSize);
          // Therefore, screen X = panX + (offsetX + x * gridSize) * zoomScale
          // To match this precisely with CSS, the element must be positioned at 0,0 and
          // translated by (pan + offset * zoom) before being scaled from its 0,0 origin.
          const mapStyle = {
            transform: `translate(${state.panOffsetX + offsetX * state.zoomScale}px, ${state.panOffsetY + offsetY * state.zoomScale}px) scale(${state.zoomScale})`,
            transformOrigin: '0 0',
            opacity: state.settings.anime4KMode && anime4KReady ? 0 : 1,
            width: `${renderedW}px`,
            height: `${renderedH}px`,
            left: '0px',
            top: '0px',
            objectFit: 'fill',
            position: 'absolute'
          };

          const sourceElement = isStaticImage ? (
              <img
                ref={mapSourceRef}
                className="map-video"
                src={mapPath}
                alt="Battle Map"
                key={state.selectedMap}
                style={mapStyle}
              />
            ) : (
              <video
                ref={(node) => {
                  videoRef.current = node;
                  mapSourceRef.current = node;
                }}
                className="map-video"
                autoPlay
                loop
                muted
                playsInline
                key={state.selectedMap}
                style={mapStyle}
              >
                <source
                  src={mapPath}
                  type="video/webm"
                />
              </video>
            );

          return (
            <>
              {sourceElement}
              {state.settings.anime4KMode && (
                <Anime4KCanvas
                  key={state.selectedMap}
                  sourceRef={mapSourceRef}
                  mode={state.settings.anime4KMode}
                  width={renderedW}
                  height={renderedH}
                  onReadyChange={setAnime4KReady}
                  className="map-video"
                  style={{
                    ...mapStyle,
                    opacity: anime4KReady ? 1 : 0,
                    zIndex: 0
                  }}
                />
              )}
            </>
          );
        })()}
        <canvas
          ref={canvasRef}
          className="game-canvas"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onContextMenu={handleContextMenu}
        />
        <canvas
          ref={explorationCanvasRef}
          style={{ display: 'none' }}
        />
        <BoardEffectIndicators state={state} dispatch={dispatch} />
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
        contextMenu.type === 'floorItem' ? (
          <ItemCacheContextMenu
            position={contextMenu.position}
            item={contextMenu.item}
            onClose={() => setContextMenu(null)}
            onAction={(action, cache, actionData) => handleFloorItemAction(action, cache || contextMenu.item, actionData)}
            isFlipped={state.battlemapRotation === 180}
            isGM={!state.networkState?.connected || state.networkState?.role === 'gamemaster'}
          />
        ) : (
          <TokenContextMenu
            position={contextMenu.position}
            entity={contextMenu.entity}
            onClose={() => setContextMenu(null)}
            onAction={(action, data) => handleContextMenuAction(action, contextMenu.entity, data)}
            isFlipped={state.battlemapRotation === 180}
          />
        )
      )}
    </div>
  );
};

export default GameBoard;
