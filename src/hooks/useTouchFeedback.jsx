/**
 * useTouchFeedback.jsx
 * Touch feedback system for enhanced user experience
 * 
 * Features:
 * - Visual ripple effects for touch interactions
 * - Color-coded touch zones (green for valid, red for invalid)
 * - Haptic feedback simulation (visual cues)
 * - Touch trail effects for drag operations
 * - Cross-component touch state management
 */

import { useState, useCallback, useEffect, useRef } from 'react';

const TOUCH_FEEDBACK_CONFIG = {
  rippleDuration: 300,
  rippleMaxScale: 4,
  trailFadeDuration: 500,
  zoneHighlightDuration: 200,
  hapticIntensity: 0.5,
  maxTouchTrailLength: 10
};

export const useTouchFeedback = (settings = {}) => {
  const [activeRipples, setActiveRipples] = useState(new Map());
  const [touchTrails, setTouchTrails] = useState(new Map());
  const [zoneStates, setZoneStates] = useState(new Map());
  const rippleCounter = useRef(0);
  const trailCounter = useRef(0);

  // Create ripple effect at position
  const createRipple = useCallback((x, y, options = {}) => {
    const {
      color = 'rgba(255, 255, 255, 0.6)',
      size = 50,
      duration = TOUCH_FEEDBACK_CONFIG.rippleDuration,
      intensity = 1.0
    } = options;

    const rippleId = `ripple-${Date.now()}-${rippleCounter.current++}`;

    const ripple = {
      id: rippleId,
      x,
      y,
      color,
      size,
      duration,
      intensity,
      createdAt: Date.now()
    };

    setActiveRipples(prev => {
      const newRipples = new Map(prev);
      newRipples.set(rippleId, ripple);
      return newRipples;
    });

    // Auto-remove ripple after duration
    setTimeout(() => {
      setActiveRipples(prev => {
        const newRipples = new Map(prev);
        newRipples.delete(rippleId);
        return newRipples;
      });
    }, duration);

    return rippleId;
  }, []);

  // Create touch trail effect
  const createTouchTrail = useCallback((touchId, startX, startY, options = {}) => {
    const {
      color = 'rgba(138, 43, 226, 0.4)',
      width = 3,
      fadeDuration = TOUCH_FEEDBACK_CONFIG.trailFadeDuration
    } = options;

    const trailId = `trail-${touchId}-${Date.now()}-${trailCounter.current++}`;

    const trail = {
      id: trailId,
      touchId,
      points: [{ x: startX, y: startY, timestamp: Date.now() }],
      color,
      width,
      fadeDuration,
      createdAt: Date.now()
    };

    setTouchTrails(prev => {
      const newTrails = new Map(prev);
      newTrails.set(trailId, trail);
      return newTrails;
    });

    return trailId;
  }, []);

  // Update touch trail with new point
  const updateTouchTrail = useCallback((trailId, x, y) => {
    setTouchTrails(prev => {
      const newTrails = new Map(prev);
      const trail = newTrails.get(trailId);

      if (trail) {
        trail.points.push({ x, y, timestamp: Date.now() });

        // Limit trail length
        if (trail.points.length > TOUCH_FEEDBACK_CONFIG.maxTouchTrailLength) {
          trail.points = trail.points.slice(-TOUCH_FEEDBACK_CONFIG.maxTouchTrailLength);
        }

        newTrails.set(trailId, trail);
      }

      return newTrails;
    });
  }, []);

  // Complete touch trail
  const completeTouchTrail = useCallback((trailId) => {
    setTouchTrails(prev => {
      const newTrails = new Map(prev);
      const trail = newTrails.get(trailId);

      if (trail) {
        const completedAt = Date.now();

        // Auto-fade trail
        setTimeout(() => {
          setTouchTrails(current => {
            const updated = new Map(current);
            updated.delete(trailId);
            return updated;
          });
        }, trail.fadeDuration);
      }

      return newTrails;
    });
  }, []);

  // Highlight touch zone
  const highlightZone = useCallback((zoneId, type = 'valid', options = {}) => {
    const {
      duration = TOUCH_FEEDBACK_CONFIG.zoneHighlightDuration,
      color = type === 'valid' ? 'rgba(0, 255, 0, 0.3)' : 'rgba(255, 0, 0, 0.3)'
    } = options;

    const zoneState = {
      id: zoneId,
      type,
      color,
      highlighted: true,
      createdAt: Date.now()
    };

    setZoneStates(prev => {
      const newStates = new Map(prev);
      newStates.set(zoneId, zoneState);
      return newStates;
    });

    // Auto-remove highlight
    setTimeout(() => {
      setZoneStates(prev => {
        const newStates = new Map(prev);
        const existing = newStates.get(zoneId);
        if (existing && existing.createdAt === zoneState.createdAt) {
          newStates.delete(zoneId);
        }
        return newStates;
      });
    }, duration);

    return zoneId;
  }, []);

  // Enhanced haptic feedback with real device vibration
  const simulateHapticFeedback = useCallback((intensity = 0.7, pattern = 'tap') => {
    // Check global settings first
    const hapticEnabled = settings?.hapticFeedbackEnabled !== false;
    const globalIntensity = settings?.hapticIntensity ?? 0.5;

    if (!hapticEnabled) return;

    // Scale final intensity by global setting
    const finalIntensity = intensity * globalIntensity;

    // Create visual haptic effect
    const hapticEffect = {
      id: `haptic-${Date.now()}`,
      intensity: finalIntensity,
      pattern,
      timestamp: Date.now()
    };

    // Apply CSS-based vibration effect to body
    document.body.style.animation = `haptic-${pattern} ${Math.floor(finalIntensity * 100)}ms ease-in-out`;

    setTimeout(() => {
      document.body.style.animation = '';
    }, Math.floor(finalIntensity * 100));

    // Real device vibration using Vibration API
    try {
      if ('vibrate' in navigator) {
        let vibrationPattern = [];

        // Different vibration patterns based on pattern type
        switch (pattern) {
          case 'tap':
            vibrationPattern = [Math.floor(finalIntensity * 20)];
            break;
          case 'double-tap':
            vibrationPattern = [Math.floor(finalIntensity * 15), 50, Math.floor(finalIntensity * 15)];
            break;
          case 'long-press':
            vibrationPattern = [Math.floor(finalIntensity * 40)];
            break;
          case 'success':
            vibrationPattern = [Math.floor(finalIntensity * 10), 30, Math.floor(finalIntensity * 20)];
            break;
          case 'error':
            vibrationPattern = [Math.floor(finalIntensity * 30), 50, Math.floor(finalIntensity * 30)];
            break;
          case 'end':
            vibrationPattern = [Math.floor(finalIntensity * 10)];
            break;
          default:
            vibrationPattern = [Math.floor(finalIntensity * 20)];
        }

        // Apply vibration with intensity scaling
        navigator.vibrate(vibrationPattern);
      }
    } catch (error) {
      console.warn('Haptic feedback failed:', error);
      // Fallback to visual feedback only
    }

    // Also create ripple at center of screen for visual feedback
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    createRipple(centerX, centerY, {
      color: 'rgba(255, 215, 0, 0.3)',
      size: 30 * finalIntensity,
      duration: Math.floor(finalIntensity * 200)
    });

    return hapticEffect.id;
  }, [settings?.hapticFeedbackEnabled, settings?.hapticIntensity, createRipple]);

  // Handle touch start feedback
  const handleTouchStart = useCallback((e, options = {}) => {
    const {
      x,
      y,
      target,
      enableRipple = true,
      enableHaptic = true,
      enableTrail = true
    } = options;

    let feedbackResults = [];

    // Create ripple effect
    if (enableRipple && x !== undefined && y !== undefined) {
      const rippleId = createRipple(x, y, {
        color: getTargetColor(target, 'start')
      });
      feedbackResults.push({ type: 'ripple', id: rippleId });
    }

    // Simulate haptic feedback
    if (enableHaptic) {
      const hapticId = simulateHapticFeedback(0.7, 'tap');
      if (hapticId) feedbackResults.push({ type: 'haptic', id: hapticId });
    }

    // Create touch trail for drag operations
    if (enableTrail && x !== undefined && y !== undefined && options.touchId) {
      const trailId = createTouchTrail(options.touchId, x, y);
      feedbackResults.push({ type: 'trail', id: trailId });
    }

    return feedbackResults;
  }, [createRipple, simulateHapticFeedback, createTouchTrail]);

  // Handle touch move feedback
  const handleTouchMove = useCallback((e, feedbackResults, options = {}) => {
    const { x, y, touchId } = options;

    feedbackResults.forEach(result => {
      if (result.type === 'trail' && x !== undefined && y !== undefined) {
        updateTouchTrail(result.id, x, y);
      }
    });
  }, [updateTouchTrail]);

  // Handle touch end feedback
  const handleTouchEnd = useCallback((e, feedbackResults, options = {}) => {
    const { target, x, y } = options;

    // Create end ripple
    if (x !== undefined && y !== undefined) {
      createRipple(x, y, {
        color: getTargetColor(target, 'end'),
        size: 40
      });
    }

    // Complete touch trails
    feedbackResults.forEach(result => {
      if (result.type === 'trail') {
        completeTouchTrail(result.id);
      }
    });

    // Simulate end haptic
    simulateHapticFeedback(0.3, 'end');
  }, [createRipple, completeTouchTrail, simulateHapticFeedback]);

  // Get appropriate color for target type and touch phase
  const getTargetColor = useCallback((target, phase = 'start') => {
    if (!target) return 'rgba(255, 255, 255, 0.6)';

    const targetClasses = target.className || '';
    const targetTag = target.tagName?.toLowerCase() || '';

    // Button interactions
    if (targetTag === 'button' || targetClasses.includes('button')) {
      return phase === 'start' ? 'rgba(76, 175, 80, 0.4)' : 'rgba(76, 175, 80, 0.2)';
    }

    // Interactive elements
    if (targetClasses.includes('interactive') || targetClasses.includes('clickable')) {
      return phase === 'start' ? 'rgba(33, 150, 243, 0.4)' : 'rgba(33, 150, 243, 0.2)';
    }

    // Token interactions
    if (targetClasses.includes('token') || target.closest('.token')) {
      return phase === 'start' ? 'rgba(255, 193, 7, 0.4)' : 'rgba(255, 193, 7, 0.2)';
    }

    // Input fields
    if (targetTag === 'input' || targetTag === 'textarea' || target.contentEditable === 'true') {
      return phase === 'start' ? 'rgba(156, 39, 176, 0.4)' : 'rgba(156, 39, 176, 0.2)';
    }

    // Default
    return phase === 'start' ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.3)';
  }, []);

  // Validate touch zone and provide feedback
  const validateTouchZone = useCallback((zoneId, isValid = true, options = {}) => {
    const { x, y, element } = options;

    // Highlight the zone
    highlightZone(zoneId, isValid ? 'valid' : 'invalid');

    // Create validation ripple
    if (x !== undefined && y !== undefined) {
      createRipple(x, y, {
        color: isValid ? 'rgba(0, 255, 0, 0.5)' : 'rgba(255, 0, 0, 0.5)',
        size: isValid ? 60 : 80,
        duration: 400
      });
    }

    // Haptic feedback for validation
    if (isValid) {
      simulateHapticFeedback(0.4, 'success');
    } else {
      simulateHapticFeedback(0.8, 'error');
    }

    return isValid;
  }, [highlightZone, createRipple, simulateHapticFeedback]);

  // Clear all feedback effects
  const clearAllFeedback = useCallback(() => {
    setActiveRipples(new Map());
    setTouchTrails(new Map());
    setZoneStates(new Map());
  }, []);

  // Toggle haptic feedback
  const toggleHapticFeedback = useCallback(() => {
    // This now just updates the global setting via dispatch if needed, 
    // but the hook itself is stateless for this setting now.
  }, []);

  // Get current state for rendering
  const getFeedbackState = useCallback(() => {
    return {
      ripples: Array.from(activeRipples.values()),
      trails: Array.from(touchTrails.values()),
      zones: Array.from(zoneStates.values()),
      hapticEnabled: settings?.hapticFeedbackEnabled !== false
    };
  }, [activeRipples, touchTrails, zoneStates, settings?.hapticFeedbackEnabled]);

  return {
    // State
    getFeedbackState,
    hapticFeedbackEnabled: settings?.hapticFeedbackEnabled !== false,

    // Core feedback functions
    createRipple,
    createTouchTrail,
    updateTouchTrail,
    completeTouchTrail,
    highlightZone,
    simulateHapticFeedback,
    validateTouchZone,

    // Touch event handlers
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,

    // Utility functions
    clearAllFeedback,
    toggleHapticFeedback,
    getTargetColor
  };
};

export default useTouchFeedback;
