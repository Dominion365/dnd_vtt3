import React, { useRef, useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { parseDiceNotation, getDiceRollSoundPath, hasDiceRollSound } from '../../utils/dice';
import sfxManager from '../../utils/sfxManager';
import './DiceBox.css';

let diceBoxModulePromise = null;

const loadDiceBoxRuntime = async () => {
  if (!diceBoxModulePromise) {
    diceBoxModulePromise = import('@3d-dice/dice-box')
      .then((module) => module.default || module)
      .catch((error) => {
        // Allow a later retry if loading was interrupted during startup/HMR.
        diceBoxModulePromise = null;
        throw error;
      });
  }

  return diceBoxModulePromise;
};

/**
 * DiceBoxComponent - 3D dice rolling component
 * Supports corner positioning for Gauntlet mode player HUDs
 * 
 * @param {string} position - 'center' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'
 * @param {string} diceColor - Hex color for dice theme (e.g., '#ff0000')
 * @param {string} diceTextColor - Hex color for the 3D dice numerals
 */
const DiceBoxComponent = ({ 
  onRollComplete, 
  notation = '2d12', 
  autoRoll = false, 
  centered = true, 
  visible = true,
  position = 'center',
  diceColor = null,
  diceTextColor = null,
  diceScale = null, // Per-player dice scale
  diceRollLocation = 'inward', // 'hud' | 'inward' | 'center'
  rollTrigger: propRollTrigger = 0 // Accept rollTrigger as prop for reliable updates
}) => {
  const { state } = useGame();
  const diceBoxRef = useRef(null);
  const containerRef = useRef(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  
  // Track config to detect changes requiring reinit
  const configRef = useRef({ diceColor: null, diceTextColor: null, diceScale: null, position: null });
  
  // Queue for pending rolls when init is in progress
  const pendingRollRef = useRef(null);
  
  // Use prop rollTrigger if provided, otherwise fall back to state
  // Props are more reliable for triggering re-renders
  const rollTrigger = propRollTrigger || state.diceState.rollTrigger;

  // Single container ID - we reuse the same DiceBox instance for all positions
  const containerId = 'dice-box-container-main';

  // Detect config changes that require reinit (NOT position - position is CSS only)
  useEffect(() => {
    const currentConfig = configRef.current;
    const effectiveColor = diceColor || state.settings.themeColor || '#1e88e5';
    const effectiveTextColor = diceTextColor || '#ffffff';
    const effectiveScale = diceScale || state.settings.diceScale || 6;
    
    // Only reinit on color/scale changes, NOT position (position is just CSS)
    if (isInitialized && (
      currentConfig.diceColor !== effectiveColor ||
      currentConfig.diceTextColor !== effectiveTextColor ||
      currentConfig.diceScale !== effectiveScale
    )) {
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
  }, [diceColor, diceTextColor, diceScale, state.settings.diceScale, state.settings.themeColor, isInitialized]);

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
        const DiceBox = await loadDiceBoxRuntime();

        // Add ID to container for selector
        containerRef.current.id = containerId;
        
        // Determine dice theme color - use prop first, then global setting, then default
        const effectiveThemeColor = diceColor || state.settings.themeColor || '#1e88e5';
        const effectiveTextColor = diceTextColor || '#ffffff';
        const normalizedTextColor = /^#[0-9a-f]{6}$/i.test(effectiveTextColor)
          ? effectiveTextColor.toLowerCase()
          : '#ffffff';
        // Version the theme path so the WebGL runtime cannot reuse a stale
        // numeral atlas after a player changes dice appearance.
        const diceTheme = `dice-text-v2-${normalizedTextColor.slice(1)}`;
        
        // Adjust scale for corner positions (smaller)
        // Use per-player scale prop, fall back to global setting
        const isCorner = position !== 'center';
        const baseScale = diceScale || state.settings.diceScale || 6;
        const effectiveScale = isCorner ? Math.max(3, baseScale * 0.6) : baseScale;
        
        // Store current config for change detection
        configRef.current = {
          diceColor: effectiveThemeColor,
          diceTextColor: normalizedTextColor,
          diceScale: baseScale,
          position: position
        };
        
        // Use v1.1.0+ API - config object only, with container property
        // Single canvas ID - reuse same instance for all positions
        const Box = new DiceBox({
          id: 'dice-canvas-main',
          container: `#${containerId}`,
          assetPath: '/assets/dice-box/',
          theme: diceTheme,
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

        await Box.init();
        
        // Store the Box instance
        diceBoxRef.current = Box;

        // Set the onRollComplete callback when initializing
        Box.onRollComplete = (results) => {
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
        console.error('[DiceBox] Failed to initialize 3D dice:', error);
      }
    };

    initDiceBox();

    // No cleanup here - cleanup happens in separate effect
  }, [isInitialized, position, diceColor, diceTextColor, diceScale, containerId, state.settings.diceScale, state.settings.themeColor, onRollComplete]);

  // Separate cleanup effect that only runs on true unmount
  useEffect(() => {
    return () => {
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

  // CRITICAL: Update the onRollComplete callback whenever it changes
  // This fixes stale closure issues where the callback set at init time
  // doesn't have access to the latest state.diceState.onComplete
  // Note: We use a ref to track if we've logged already to reduce console spam
  const hasLoggedCallbackUpdate = useRef(false);
  
  useEffect(() => {
    if (diceBoxRef.current && isInitialized) {
      hasLoggedCallbackUpdate.current = true;
      diceBoxRef.current.onRollComplete = (results) => {
        setIsRolling(false);
        if (onRollComplete) {
          const total = results.reduce((sum, die) => sum + die.value, 0);
          const rolls = results.map(die => die.value);
          onRollComplete({ rolls, total, results });
        }
      };
    }
  }, [onRollComplete, isInitialized]);

 // Track last notation to allow same roll to trigger multiple times
  const lastNotationRef = useRef(null);
  const rollCountRef = useRef(0);
  
  // Track the last rollTrigger to detect new roll requests
  const lastRollTriggerRef = useRef(0); // Initialize to 0, not rollTrigger

  // Reset roll count when dice becomes inactive
  useEffect(() => {
    if (!visible) {
      rollCountRef.current = 0;
    }
  }, [visible]);

  useEffect(() => {
    // Check if this is a new roll request (rollTrigger increased)
    const isNewRollRequest = rollTrigger > lastRollTriggerRef.current;
    
    if (autoRoll && visible) {
      // Use rollTrigger to force re-roll even with same notation
      lastNotationRef.current = notation;
      
      // If not initialized yet, queue the roll
      if (!isInitialized || !diceBoxRef.current) {
        pendingRollRef.current = notation;
        // Still update the trigger ref so we don't re-roll when initialized
        lastRollTriggerRef.current = rollTrigger;
        return;
      }
      
      // Only roll if this is a new request OR if we haven't rolled yet for this visibility session
      if (isNewRollRequest || rollCountRef.current === 0) {
        rollCountRef.current++;
        lastRollTriggerRef.current = rollTrigger;
        rollDiceInternal(notation);
      } else {
        lastRollTriggerRef.current = rollTrigger;
      }
    } else {
      // Update trigger ref even when not rolling to stay in sync
      lastRollTriggerRef.current = rollTrigger;
    }
  }, [autoRoll, notation, isInitialized, visible, rollTrigger]);

  // Internal roll function that assumes initialization is complete
  const rollDiceInternal = async (diceNotation) => {
    if (!diceBoxRef.current) {
      return;
    }

    const parsed = parseDiceNotation(diceNotation);
    if (!parsed) {
      return;
    }

    setIsRolling(true);

    try {
      // Play dice sound using sfxManager (respects dice volume setting)
      if (state.settings.diceSoundEnabled) {
        sfxManager.playDice(diceNotation);
      }

      // Convert notation to dice-box format
      const rollNotation = `${parsed.count}d${parsed.sides}`;
      await diceBoxRef.current.roll(rollNotation);
    } catch (error) {
      setIsRolling(false);
    }
  };

  // Public roll function that handles queueing if needed
  const rollDice = async (diceNotation) => {
    if (!isInitialized || !diceBoxRef.current) {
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
  // Corner result cards occupy the outer edge of the HUD. Keep the physical
  // dice tray immediately inward so a die can never settle on top of its total.
  const cornerDiceInset = 'clamp(300px, 30vw, 390px)';
  const normalizedRollLocation = ['hud', 'inward', 'center'].includes(diceRollLocation)
    ? diceRollLocation
    : 'inward';
  const cornerOffset = normalizedRollLocation === 'hud' ? '20px' : cornerDiceInset;
  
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

    if (normalizedRollLocation === 'center') {
      return {
        ...baseStyles,
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: `${traySize}px`,
        height: `${traySize}px`
      };
    }
    
    switch (position) {
      case 'topLeft':
        return {
          ...baseStyles,
          top: '20px',
          left: cornerOffset,
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'topRight':
        return {
          ...baseStyles,
          top: '20px',
          right: cornerOffset,
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'bottomLeft':
        return {
          ...baseStyles,
          bottom: '20px',
          left: cornerOffset,
          width: `${cornerTraySize}px`,
          height: `${cornerTraySize}px`
        };
      case 'bottomRight':
        return {
          ...baseStyles,
          bottom: '20px',
          right: cornerOffset,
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
