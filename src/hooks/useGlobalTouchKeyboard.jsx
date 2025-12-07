/**
 * useGlobalTouchKeyboard.jsx
 * Global TouchKeyboard management system for D&D VTT
 * 
 * Features:
 * - Auto-detect touch-capable devices
 * - Global settings integration (enableTouchKeyboard)
 * - Cross-component keyboard management
 * - Gauntlet mode dual orientation support
 * - Multiple simultaneous keyboard instances
 * - Real input field connection with value sync
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext/index';

// Detect if device supports touch
const isTouchDevice = () => {
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    navigator.msMaxTouchPoints > 0 ||
    // Additional detection for modern touch devices
    (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function')
  );
};

// Auto-detect device capabilities
const getDeviceCapabilities = () => {
  const hasTouch = isTouchDevice();
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isTablet = hasTouch && !/Mobile|Android|iPhone|iPod|BlackBerry|IEMobile/i.test(navigator.userAgent);
  
  return {
    hasTouch,
    isMobile,
    isTablet,
    hasAccelerometer: 'DeviceMotionEvent' in window,
    hasGyroscope: 'DeviceOrientationEvent' in window
  };
};

export const useGlobalTouchKeyboard = () => {
  const { state, updateSettings } = useGame();
  const [deviceCapabilities, setDeviceCapabilities] = useState(getDeviceCapabilities());
  const [activeKeyboards, setActiveKeyboards] = useState(new Map()); // Track multiple keyboards
  const [focusedInputs, setFocusedInputs] = useState(new Map()); // Track focused input elements
  const keyboardIdCounter = useRef(0);
  
  // Update device capabilities on resize/orientation change
  useEffect(() => {
    const handleResize = () => {
      setDeviceCapabilities(getDeviceCapabilities());
    };
    
    const handleOrientationChange = () => {
      setTimeout(handleResize, 500); // Delay to handle orientation change
    };
    
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  // Check if touch keyboard should be enabled
  const isTouchKeyboardEnabled = () => {
    // Always enable if device has touch and setting is explicitly enabled
    if (deviceCapabilities.hasTouch && state.settings.enableTouchKeyboard !== false) {
      return true;
    }
    
    // Enable for Gauntlet mode regardless of setting (compatibility)
    if (state.gauntletModeActive) {
      return true;
    }
    
    // Enable for demo mode
    if (state.demoModeActive) {
      return true;
    }
    
    return false;
  };

  // Generate unique keyboard ID
  const generateKeyboardId = useCallback(() => {
    keyboardIdCounter.current += 1;
    return `touch-keyboard-${keyboardIdCounter.current}`;
  }, []);

  // Register a new keyboard instance
  const registerKeyboard = useCallback((id, config = {}) => {
    setActiveKeyboards(prev => {
      const newKeyboards = new Map(prev);
      newKeyboards.set(id, {
        id,
        ...config,
        timestamp: Date.now()
      });
      return newKeyboards;
    });
    return id;
  }, []);

  // Unregister keyboard instance
  const unregisterKeyboard = useCallback((id) => {
    setActiveKeyboards(prev => {
      const newKeyboards = new Map(prev);
      newKeyboards.delete(id);
      return newKeyboards;
    });
  }, []);

  // Register input field with touch keyboard
  const registerInputField = useCallback((inputElement, options = {}) => {
    if (!inputElement || !isTouchKeyboardEnabled() || !deviceCapabilities.hasTouch) {
      return;
    }

    const keyboardId = generateKeyboardId();
    const placeholder = options.placeholder || inputElement.placeholder || inputElement.id || inputElement.className || 'Input';
    const maxLength = options.maxLength || parseInt(inputElement.getAttribute('maxlength')) || 100;
    const position = options.position || 'bottom';

    // Create keyboard instance config
    const keyboardConfig = {
      id: keyboardId,
      keyboardId,
      inputElement,
      placeholder,
      maxLength,
      position,
      value: inputElement.value || '',
      autoFocus: options.autoFocus !== false,
      showCloseButton: options.showCloseButton !== false,
      onChange: (newValue) => {
        // Update input element value
        if (inputElement && inputElement.ownerDocument) {
          // Update the actual input value
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          nativeInputValueSetter.call(inputElement, newValue);
          
          // Dispatch input event to trigger React/other frameworks
          inputElement.dispatchEvent(new Event('input', { bubbles: true }));
        }
        
        // Update keyboard state
        setActiveKeyboards(prev => {
          const newKeyboards = new Map(prev);
          const keyboard = newKeyboards.get(keyboardId);
          if (keyboard) {
            newKeyboards.set(keyboardId, { ...keyboard, value: newValue });
          }
          return newKeyboards;
        });
      },
      onSubmit: (value) => {
        // Submit handler - could trigger form submission or blur
        if (inputElement && inputElement.form) {
          inputElement.form.submit();
        } else {
          inputElement?.blur();
        }
        unregisterKeyboard(keyboardId);
      },
      onClose: () => {
        inputElement?.blur();
        unregisterKeyboard(keyboardId);
      }
    };

    // Register the keyboard
    registerKeyboard(keyboardId, keyboardConfig);

    // Track focused input
    setFocusedInputs(prev => {
      const newFocused = new Map(prev);
      newFocused.set(inputElement, keyboardId);
      return newFocused;
    });

    // Handle input events
    const handleInput = () => {
      // Update keyboard value when input changes
      setActiveKeyboards(prev => {
        const newKeyboards = new Map(prev);
        const keyboard = newKeyboards.get(keyboardId);
        if (keyboard) {
          newKeyboards.set(keyboardId, { ...keyboard, value: inputElement.value || '' });
        }
        return newKeyboards;
      });
    };

    const handleFocus = () => {
      // Keyboard already registered, just update state
      setActiveKeyboards(prev => {
        const newKeyboards = new Map(prev);
        const keyboard = newKeyboards.get(keyboardId);
        if (keyboard) {
          newKeyboards.set(keyboardId, { ...keyboard, value: inputElement.value || '' });
        }
        return newKeyboards;
      });
    };

    const handleBlur = () => {
      // Auto-unregister keyboard after blur (with delay to allow focus on keyboard)
      setTimeout(() => {
        if (!inputElement.matches(':focus')) {
          setFocusedInputs(prev => {
            const newFocused = new Map(prev);
            newFocused.delete(inputElement);
            return newFocused;
          });
          unregisterKeyboard(keyboardId);
        }
      }, 200);
    };

    // Add event listeners
    inputElement.addEventListener('input', handleInput);
    inputElement.addEventListener('focus', handleFocus);
    inputElement.addEventListener('blur', handleBlur);

    // Return cleanup function
    return () => {
      inputElement.removeEventListener('input', handleInput);
      inputElement.removeEventListener('focus', handleFocus);
      inputElement.removeEventListener('blur', handleBlur);
      setFocusedInputs(prev => {
        const newFocused = new Map(prev);
        newFocused.delete(inputElement);
        return newFocused;
      });
      unregisterKeyboard(keyboardId);
    };
  }, [isTouchKeyboardEnabled, deviceCapabilities.hasTouch, generateKeyboardId, registerKeyboard, unregisterKeyboard]);

  // Unregister input field
  const unregisterInputField = useCallback((inputElement) => {
    setFocusedInputs(prev => {
      const newFocused = new Map(prev);
      const keyboardId = newFocused.get(inputElement);
      if (keyboardId) {
        newFocused.delete(inputElement);
        unregisterKeyboard(keyboardId);
      }
      return newFocused;
    });
  }, [unregisterKeyboard]);

  // Get focused input info
  const getFocusedInput = useCallback(() => {
    // Return the most recently focused input
    const entries = Array.from(focusedInputs.entries());
    if (entries.length === 0) return null;
    
    const [inputElement, keyboardId] = entries[entries.length - 1];
    const keyboard = activeKeyboards.get(keyboardId);
    
    if (!keyboard) return null;

    return {
      value: keyboard.value || '',
      onChange: keyboard.onChange,
      onSubmit: keyboard.onSubmit,
      onClose: keyboard.onClose,
      placeholder: keyboard.placeholder,
      maxLength: keyboard.maxLength,
      keyboardId: keyboard.keyboardId,
      position: keyboard.position
    };
  }, [focusedInputs, activeKeyboards]);

  // Clear focused input
  const clearFocusedInput = useCallback(() => {
    const entries = Array.from(focusedInputs.entries());
    if (entries.length > 0) {
      const [inputElement] = entries[entries.length - 1];
      inputElement.blur();
      setFocusedInputs(new Map());
    }
  }, [focusedInputs]);

  // Auto-attach to common input patterns
  const autoAttachToInputs = useCallback((selector = 'input, textarea, [contenteditable]') => {
    if (!isTouchKeyboardEnabled() || !deviceCapabilities.hasTouch) {
      return () => {};
    }

    const inputs = document.querySelectorAll(selector);
    const cleanupFunctions = [];

    inputs.forEach((input, index) => {
      // Skip if already attached or if it's in a touch-friendly component
      if (input.hasAttribute('data-touch-keyboard-registered') || 
          input.closest('.touch-keyboard') ||
          input.closest('.no-auto-keyboard')) {
        return;
      }

      const cleanup = registerInputField(input, {
        position: index % 2 === 0 ? 'bottom' : 'top', // Alternate positions
        autoFocus: false,
        placeholder: input.getAttribute('placeholder') || '',
        maxLength: parseInt(input.getAttribute('maxlength')) || 100
      });

      if (cleanup) {
        cleanupFunctions.push(cleanup);
        input.setAttribute('data-touch-keyboard-registered', 'true');
      }
    });

    // Return cleanup function
    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
      inputs.forEach(input => {
        input.removeAttribute('data-touch-keyboard-registered');
      });
    };
  }, [isTouchKeyboardEnabled, deviceCapabilities.hasTouch, registerInputField]);

  // Get optimal keyboard position based on context
  const getOptimalPosition = useCallback((context = {}) => {
    const { 
      isGauntletMode = state.gauntletModeActive,
      playerPosition = 'bottom',
      screenPosition = 'center'
    } = context;

    if (isGauntletMode) {
      // In Gauntlet mode, use dual orientation based on player position
      return playerPosition === 'top' ? 'top' : 'bottom';
    }

    // For other modes, use screen position
    return screenPosition === 'top' ? 'top' : 'bottom';
  }, [state.gauntletModeActive]);

  // Settings helper
  const updateTouchKeyboardSettings = useCallback((settings) => {
    updateSettings({ 
      enableTouchKeyboard: settings.enableTouchKeyboard,
      touchSensitivity: settings.touchSensitivity,
      enableTouchGestures: settings.enableTouchGestures,
      touchFeedbackEnabled: settings.touchFeedbackEnabled,
      ...settings
    });
  }, [updateSettings]);

  // Get device info for debugging
  const getDeviceInfo = useCallback(() => {
    return {
      ...deviceCapabilities,
      touchKeyboardEnabled: isTouchKeyboardEnabled(),
      activeKeyboardCount: activeKeyboards.size,
      focusedInputsCount: focusedInputs.size,
      isTouchKeyboardEnabledGlobally: state.settings.enableTouchKeyboard !== false,
      gauntletModeActive: state.gauntletModeActive,
      demoModeActive: state.demoModeActive
    };
  }, [deviceCapabilities, isTouchKeyboardEnabled, activeKeyboards.size, focusedInputs.size, state.settings.enableTouchKeyboard, state.gauntletModeActive, state.demoModeActive]);

  return {
    // Core functionality
    isTouchKeyboardEnabled: isTouchKeyboardEnabled(),
    deviceCapabilities,
    activeKeyboards: Array.from(activeKeyboards.values()),
    
    // Input field management
    registerInputField,
    unregisterInputField,
    getFocusedInput,
    clearFocusedInput,
    
    // Legacy compatibility
    autoAttachToInputs,
    showKeyboard: registerInputField, // Alias for compatibility
    attachToInput: registerInputField, // Alias for compatibility
    registerKeyboard,
    unregisterKeyboard,
    
    // Utility functions
    getOptimalPosition,
    updateTouchKeyboardSettings,
    getDeviceInfo,
    
    // State helpers
    hasActiveKeyboards: activeKeyboards.size > 0,
    hasFocusedInputs: focusedInputs.size > 0,
    shouldShowNativeKeyboard: !deviceCapabilities.hasTouch || state.settings.enableTouchKeyboard === false
  };
};

export default useGlobalTouchKeyboard;