import React, { useRef, useEffect, useState } from 'react';
import DiceBox from '@3d-dice/dice-box';
import { useGame } from '../../context/GameContext';
import { parseDiceNotation, getDiceRollSoundPath, hasDiceRollSound } from '../../utils/dice';
import sfxManager from '../../utils/sfxManager';
import './DiceBox.css';

/**
 * DiceBoxComponent - 3D dice rolling component
 * Supports corner positioning for Gauntlet mode player HUDs
 * 
 * @param {string} position - 'center' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'
 * @param {string} diceColor - Hex color for dice theme (e.g., '#ff0000')
 */
const DiceBoxComponent = ({ 
  onRollComplete, 
  notation = '2d12', 
  autoRoll = false, 
  centered = true, 
  visible = true,
  position = 'center',
  diceColor = null,
  diceScale = null // Per-player dice scale
}) => {
  const { state } = useGame();
  const diceBoxRef = useRef(null);
  const containerRef = useRef(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  
  // Track config to detect changes requiring reinit
  const configRef = useRef({ diceColor: null, diceScale: null, position: null });
  
  // Queue for pending rolls when init is in progress
  const pendingRollRef = useRef(null);
  
  // Extract rollTrigger from diceState to force re-rolls with same notation
  const rollTrigger = state.diceState.rollTrigger;

  // Single container ID - we reuse the same DiceBox instance for all positions
  const containerId = 'dice-box-container-main';

  // Detect config changes that require reinit (NOT position - position is CSS only)
  useEffect(() => {
    const currentConfig = configRef.current;
    const effectiveColor = diceColor || state.settings.themeColor || '#1e88e5';
    const effectiveScale = diceScale || state.settings.diceScale || 6;
    
    // Only reinit on color/scale changes, NOT position (position is just CSS)
    if (isInitialized && (
      currentConfig.diceColor !== effectiveColor ||
      currentConfig.diceScale !== effectiveScale
    )) {
      console.log('[DiceBox] Config changed, reinitializing...', { 
        oldColor: currentConfig.diceColor, newColor: effectiveColor,
        oldScale: currentConfig.diceScale, newScale: effectiveScale
      });
      // Cleanup old instance and reinitialize
      if (diceBoxRef.current) {
        try {
          diceBoxRef.current.clear();
        } catch (e) {
          // Ignore cleanup errors
        }
        diceBoxRef.current = null;
      }
      // Also clear the container's canvas elements
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
      setIsInitialized(false);
    }
  }, [diceColor, diceScale, state.settings.diceScale, state.settings.themeColor, isInitialized]);

  // Clear any stale dice on mount (from previous sessions)
  useEffect(() => {
    // On component mount, clear any orphaned canvas elements
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current || isInitialized) return;

    const initDiceBox = async () => {
      try {
        // Add ID to container for selector
        containerRef.current.id = containerId;
        
        console.log('[DiceBox] Initializing with container:', containerId);
        console.log('[DiceBox] Container element:', containerRef.current);
        
        // Determine dice theme color - use prop first, then global setting, then default
        const effectiveThemeColor = diceColor || state.settings.themeColor || '#1e88e5';
        
        // Adjust scale for corner positions (smaller)
        // Use per-player scale prop, fall back to global setting
        const isCorner = position !== 'center';
        const baseScale = diceScale || state.settings.diceScale || 6;
        const effectiveScale = isCorner ? Math.max(3, baseScale * 0.6) : baseScale;
        
        console.log('[DiceBox] Config:', { effectiveThemeColor, effectiveScale, position });
        
        // Store current config for change detection
        configRef.current = {
          diceColor: effectiveThemeColor,
          diceScale: baseScale,
          position: position
        };
        
        // Use v1.1.0+ API - config object only, with container property
        // Single canvas ID - reuse same instance for all positions
        const Box = new DiceBox({
          id: 'dice-canvas-main',
          container: `#${containerId}`,
          assetPath: '/assets/dice-box/',
          theme: 'default',
          themeColor: effectiveThemeColor,
          offscreen: true,
          scale: effectiveScale,
          lightIntensity: 0.9,
          shadowTransparency: 0.8,
          enableShadows: true,
          gravity: 2,
          mass: 1,
          friction: 0.8,
          restitution: 0.3,
          angularDamping: 0.4,
          linearDamping: 0.5,
          spinForce: 6,
          throwForce: 5,
          startingHeight: 8
        });

        console.log('[DiceBox] Created DiceBox instance, calling init...');
        await Box.init();
        console.log('[DiceBox] DiceBox initialized successfully!');
        
        // Store the Box instance
        diceBoxRef.current = Box;

        // Set the onRollComplete callback when initializing
        Box.onRollComplete = (results) => {
          console.log('[DiceBox] Roll complete:', results);
          setIsRolling(false);
          if (onRollComplete) {
            const total = results.reduce((sum, die) => sum + die.value, 0);
            const rolls = results.map(die => die.value);
            onRollComplete({ rolls, total, results });
          }
        };
        
        // Set initialized state
        setIsInitialized(true);
        
        // Execute any pending roll that was queued during initialization
        if (pendingRollRef.current) {
          console.log('[DiceBox] Executing pending roll:', pendingRollRef.current);
          const pendingNotation = pendingRollRef.current;
          pendingRollRef.current = null;
          // Use setTimeout to ensure state is updated
          setTimeout(() => {
            if (diceBoxRef.current) {
              rollDiceInternal(pendingNotation);
            }
          }, 50);
        }
      } catch (error) {
        console.error('[DiceBox] Failed to initialize DiceBox:', error);
        console.error('[DiceBox] Error stack:', error.stack);
      }
    };

    initDiceBox();

    // No cleanup here - cleanup happens in separate effect
  }, [isInitialized, position, diceColor, diceScale, containerId, state.settings.diceScale, state.settings.themeColor, onRollComplete]);

  // Separate cleanup effect that only runs on true unmount
  useEffect(() => {
    return () => {
      console.log('[DiceBox] Component unmounting, cleaning up...');
      if (diceBoxRef.current) {
        try {
          diceBoxRef.current.clear();
        } catch (e) {
          // Ignore cleanup errors
        }
        diceBoxRef.current = null;
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []); // Empty deps = only runs on unmount

 // Track last notation to allow same roll to trigger multiple times
  const lastNotationRef = useRef(null);
  const rollCountRef = useRef(0);

  useEffect(() => {
    if (autoRoll && visible) {
      // Use rollTrigger to force re-roll even with same notation
      lastNotationRef.current = notation;
      
      // If not initialized yet, queue the roll
      if (!isInitialized || !diceBoxRef.current) {
        console.log('[DiceBox] Queueing roll for after init:', notation);
        pendingRollRef.current = notation;
        return;
      }
      
      rollDiceInternal(notation);
    }
  }, [autoRoll, notation, isInitialized, visible, rollTrigger]);

  // Internal roll function that assumes initialization is complete
  const rollDiceInternal = async (diceNotation) => {
    console.log('[DiceBox] rollDiceInternal called:', { diceNotation, hasDiceBox: !!diceBoxRef.current });
    
    if (!diceBoxRef.current) {
      console.warn('[DiceBox] Cannot roll - no DiceBox instance');
      return;
    }

    const parsed = parseDiceNotation(diceNotation);
    if (!parsed) {
      console.warn('[DiceBox] Failed to parse notation:', diceNotation);
      return;
    }

    setIsRolling(true);
    console.log('[DiceBox] Rolling:', parsed);

    try {
      // Play dice sound using sfxManager (respects dice volume setting)
      if (state.settings.diceSoundEnabled) {
        sfxManager.playDice(diceNotation);
      }

      // Convert notation to dice-box format
      const rollNotation = `${parsed.count}d${parsed.sides}`;
      console.log('[DiceBox] Calling diceBox.roll with:', rollNotation);
      await diceBoxRef.current.roll(rollNotation);
    } catch (error) {
      console.error('[DiceBox] Roll error:', error);
      setIsRolling(false);
    }
  };

  // Public roll function that handles queueing if needed
  const rollDice = async (diceNotation) => {
    console.log('[DiceBox] rollDice called:', { diceNotation, isInitialized, hasDiceBox: !!diceBoxRef.current });
    
    if (!isInitialized || !diceBoxRef.current) {
      console.log('[DiceBox] Queueing roll:', diceNotation);
      pendingRollRef.current = diceNotation;
      return;
    }
    
    rollDiceInternal(diceNotation);
  };

  const clearDice = () => {
    if (diceBoxRef.current) {
      diceBoxRef.current.clear();
      setIsRolling(false);
    }
  };

  const traySize = state.settings.diceTraySize || 400;
  const isCornerPosition = position !== 'center';
  const cornerTraySize = Math.min(300, traySize * 0.6);
  
  // Calculate position styles based on position prop
  const getPositionStyles = () => {
    const baseStyles = {
      position: 'fixed',
      pointerEvents: 'none',
      opacity: visible ? 1 : 0,
      visibility: visible ? 'visible' : 'hidden',
      transition: 'opacity 0.3s ease',
      zIndex: 999999
    };
    
    switch (position) {
      case 'topLeft':
        return {
          ...baseStyles,
          top: '20px',
          left: '20px',
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'topRight':
        return {
          ...baseStyles,
          top: '20px',
          right: '20px',
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'bottomLeft':
        return {
          ...baseStyles,
          bottom: '20px',
          left: '20px',
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'bottomRight':
        return {
          ...baseStyles,
          bottom: '20px',
          right: '20px',
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'center':
      default:
        return {
          ...baseStyles,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: `${traySize}px`,
          height: `${traySize}px`
        };
    }
  };
  
  return (
    <div
      className={`dice-box-wrapper ${position === 'center' ? 'centered' : `corner-${position}`}`}
      style={getPositionStyles()}
    >
      <div ref={containerRef} className="dice-box-container" />
      {!autoRoll && !centered && (
        <div className="dice-controls">
          <button
            onClick={() => rollDice(notation)}
            disabled={isRolling || !isInitialized}
            className="roll-button"
          >
            {isRolling ? 'Rolling...' : `Roll ${notation}`}
          </button>
          <button
            onClick={clearDice}
            disabled={!isInitialized}
            className="clear-button"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
};

export default DiceBoxComponent;
