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

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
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

// Helper to determine if an element is a text-like input that should trigger the keyboard
const isTextLikeInput = (el) => {
  if (!el || !(el instanceof HTMLElement)) return false;

  // Exclude disabled or readonly
  if (el.disabled || el.readOnly) return false;

  const tagName = el.tagName.toUpperCase();

  // Textareas are always text-like
  if (tagName === 'TEXTAREA') return true;

  // Contenteditable elements are text-like
  if (el.contentEditable === 'true' || el.getAttribute('contenteditable') === 'true') {
    // Avoid double-attaching to our own keyboard input or other designated "no-auto" areas
    if (el.closest('.touch-keyboard') || el.closest('.no-auto-keyboard')) return false;
    return true;
  }

  // For inputs, filter by type (Whitelist approach is safer)
  if (tagName === 'INPUT') {
    const type = el.getAttribute('type')?.toLowerCase() || el.type?.toLowerCase() || 'text';
    const textTypes = ['text', 'number', 'email', 'password', 'search', 'tel', 'url'];

    // Explicitly exclude common non-text types as a double-safety
    if (['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color'].includes(type)) {
      return false;
    }

    return textTypes.includes(type);
  }

  return false;
};

// Auto-detect device capabilities
const getDeviceCapabilities = () => {
  const hasTouch = isTouchDevice();
  const ua = navigator.userAgent;

  // Refined detection to distinguish between Mobile/Tablet and Touch-screen Desktops
  const isMobile = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIPad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);

  const isTablet = isIPad || isAndroidTablet;

  // Explicitly detect Desktop OS even if they have touch
  const isDesktop = /Windows NT|Macintosh|Linux/i.test(ua) && !isMobile && !isTablet;

  return {
    hasTouch,
    isMobile,
    isTablet,
    isDesktop,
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
  const checkIsEnabled = useCallback(() => {
    // 1. Explicitly enabled in settings (Manual override)
    if (state.settings.enableTouchKeyboard === true) {
      return true;
    }

    // 2. Explicitly disabled in settings (Manual override)
    if (state.settings.enableTouchKeyboard === false) {
      return false;
    }

    // 3. Default behavior when setting is NOT set (null/undefined)

    // Auto-enable for special modes where tabletop/TV usage is common
    if (state.gauntletModeActive || state.demoModeActive || state.adventureModeActive) {
      return true;
    }

    // For regular usage (on Phone, Tablet, or PC), we default to FALSE
    // to allow native/physical keyboards to take precedence as requested.
    return false;
  }, [state.settings.enableTouchKeyboard, state.gauntletModeActive, state.demoModeActive, state.adventureModeActive]);

  // Memoize the boolean value for stability across renders
  const touchKeyboardEnabled = useMemo(() => checkIsEnabled(), [checkIsEnabled]);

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
    if (!inputElement || !touchKeyboardEnabled) {
      return;
    }

    // Skip non-text inputs (robust check)
    if (!isTextLikeInput(inputElement)) {
      return;
    }

    // Check if ALREADY registered to avoid double-listeners and race conditions
    // Use the primary ID attribute as our marker
    if (inputElement.hasAttribute('data-touch-keyboard-id')) {
      return;
    }

    const keyboardId = generateKeyboardId();
    const placeholder = options.placeholder || inputElement.placeholder || inputElement.id || inputElement.className || 'Input';
    const maxLength = options.maxLength || parseInt(inputElement.getAttribute('maxlength') || '100');

    // Auto-detect position based on screen location if not provided
    let position = options.position;
    if (!position) {
      const dataAttr = inputElement.getAttribute('data-keyboard-position');
      if (dataAttr === 'top' || dataAttr === 'bottom') {
        position = dataAttr;
      } else {
        const rect = inputElement.getBoundingClientRect();
        const screenMid = window.innerHeight / 2;
        // Optimization: if rect.top is 0 (not in DOM yet?), default to bottom
        position = (rect.top > 0 && rect.top < screenMid) ? 'bottom' : (rect.top >= screenMid ? 'top' : 'bottom');
      }
    }

    // Store original inputmode to restore it later
    const originalInputMode = inputElement.getAttribute('inputmode');

    // Prevent native keyboard on touch devices ONLY if our custom touch keyboard is enabled
    // and strictly on mobile/tablet devices. 
    // If NOT on mobile/tablet (e.g. Touch Laptop), we only set inputmode=none if 
    // enableTouchKeyboard is EXPLICITLY set to true to avoid dual keyboards.
    const isActuallyMobileOrTablet = deviceCapabilities.isMobile || deviceCapabilities.isTablet;
    const shouldHideNativeKeyboard = isActuallyMobileOrTablet || state.settings.enableTouchKeyboard === true;

    if (touchKeyboardEnabled && deviceCapabilities.hasTouch && shouldHideNativeKeyboard) {
      inputElement.setAttribute('inputmode', 'none');
    }

    // Use single attribute as the single source of truth for registration
    inputElement.setAttribute('data-touch-keyboard-id', keyboardId);

    // Detect if numeric input
    const isNumeric = inputElement.type === 'number' || inputElement.getAttribute('inputmode') === 'numeric';

    // Create keyboard instance config
    const keyboardConfig = {
      id: keyboardId,
      keyboardId,
      inputElement,
      value: inputElement.value || '',
      placeholder: placeholder,
      maxLength: maxLength,
      position: position,
      initialLayout: isNumeric ? 'numbers' : 'letters',
      autoFocus: options.autoFocus !== false,
      showCloseButton: options.showCloseButton !== false,
      onChange: (valueOrUpdater) => {
        // Update input element value
        if (inputElement && inputElement.ownerDocument) {
          const currentValue = inputElement.value || '';
          let newValue = typeof valueOrUpdater === 'function' ? valueOrUpdater(currentValue) : valueOrUpdater;

          // Enforce maxLength
          if (newValue.length > maxLength) {
            newValue = newValue.slice(0, maxLength);
          }

          // Update the actual input value using the correct prototype setter
          const prototype = inputElement instanceof HTMLTextAreaElement
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;

          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;

          if (nativeInputValueSetter) {
            nativeInputValueSetter.call(inputElement, newValue);
            // Dispatch input event to trigger React/other frameworks
            inputElement.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            // Fallback for elements without standard value setter (e.g. contenteditable)
            inputElement.value = newValue;
            inputElement.dispatchEvent(new Event('input', { bubbles: true }));
          }

          // Update keyboard state with the resolved value
          setActiveKeyboards(prev => {
            const newKeyboards = new Map(prev);
            const keyboard = newKeyboards.get(keyboardId);
            if (keyboard) {
              newKeyboards.set(keyboardId, { ...keyboard, value: newValue });
            }
            return newKeyboards;
          });
        }
      },
      onSubmit: (value) => {
        // Submit handler - could trigger form submission or blur
        if (inputElement && inputElement.form) {
          inputElement.form.submit();
        } else {
          // Dispatch Enter key event for components that listen to keydown (like Chat)
          const enterEvent = new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
          });
          inputElement.dispatchEvent(enterEvent);

          inputElement?.blur();
        }
      },
      onClose: () => {
        inputElement?.blur();
      }
    };

    // Register the keyboard
    registerKeyboard(keyboardId, keyboardConfig);

    // Handle input events
    const handleInput = () => {
      // Passive sync – TouchKeyboard now handles display updates locally
    };

    const handleFocus = () => {
      // Robust re-verify it's still a text-like input at focus time
      if (!isTextLikeInput(inputElement)) {
        return;
      }

      // Track focused input
      setFocusedInputs(prev => {
        const newFocused = new Map(prev);
        newFocused.set(inputElement, keyboardId);
        return newFocused;
      });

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
        }
      }, 200);
    };

    // Handle autoFocus if requested
    if (options.autoFocus) {
      handleFocus();
    }

    // Add event listeners
    inputElement.addEventListener('input', handleInput);
    inputElement.addEventListener('focus', handleFocus);
    inputElement.addEventListener('blur', handleBlur);

    // Return cleanup function
    return () => {
      inputElement.removeEventListener('input', handleInput);
      inputElement.removeEventListener('focus', handleFocus);
      inputElement.removeEventListener('blur', handleBlur);
      inputElement.removeAttribute('data-touch-keyboard-id');

      if (originalInputMode) {
        inputElement.setAttribute('inputmode', originalInputMode);
      } else {
        inputElement.removeAttribute('inputmode');
      }

      setFocusedInputs(prev => {
        const newFocused = new Map(prev);
        newFocused.delete(inputElement);
        return newFocused;
      });
      unregisterKeyboard(keyboardId);
    };
  }, [touchKeyboardEnabled, deviceCapabilities, generateKeyboardId, registerKeyboard, unregisterKeyboard, state.settings.enableTouchKeyboard]);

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

    if (!keyboard || !inputElement) return null;

    // Apply global position override if set
    const globalPositionMode = state.settings.touchKeyboardPositionMode || 'auto';
    const effectivePosition = globalPositionMode !== 'auto' ? globalPositionMode : keyboard.position;

    return {
      inputElement, // Pass the raw element for direct reading
      onChange: keyboard.onChange,
      onSubmit: keyboard.onSubmit,
      onClose: keyboard.onClose,
      placeholder: keyboard.placeholder,
      maxLength: keyboard.maxLength,
      keyboardId: keyboard.keyboardId,
      position: effectivePosition,
      initialLayout: keyboard.initialLayout
    };
  }, [focusedInputs, activeKeyboards, state.settings.touchKeyboardPositionMode]);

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
  const autoAttachToInputs = useCallback((selector = 'input[type="text"], input[type="number"], input[type="email"], input[type="password"], input[type="search"], input[type="tel"], input[type="url"], input:not([type]), textarea, [contenteditable="true"]') => {
    if (!touchKeyboardEnabled) {
      return () => { };
    }

    const inputs = document.querySelectorAll(selector);
    const cleanupFunctions = [];

    inputs.forEach((input) => {
      // Skip if already attached or if it's in a touch-friendly component
      if (input.hasAttribute('data-touch-keyboard-id') ||
        input.closest('.touch-keyboard') ||
        input.closest('.no-auto-keyboard')) {
        return;
      }

      const cleanup = registerInputField(input, {
        autoFocus: false,
        placeholder: input.getAttribute('placeholder') || '',
        maxLength: parseInt(input.getAttribute('maxlength') || '100')
      });

      if (cleanup) {
        cleanupFunctions.push(cleanup);
      }
    });

    // Return cleanup function
    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }, [touchKeyboardEnabled, registerInputField]);

  const getOptimalPosition = useCallback((context = {}) => {
    const {
      isGauntletMode = state.gauntletModeActive,
      element = null,
      screenPosition = 'center'
    } = context;

    // If element is provided, use its screen position
    if (element) {
      const rect = element.getBoundingClientRect();
      const screenMid = window.innerHeight / 2;
      return rect.top < screenMid ? 'bottom' : 'top';
    }

    if (isGauntletMode) {
      // In Gauntlet mode, default based on common patterns if no element
      return 'bottom';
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
      touchKeyboardEnabled: touchKeyboardEnabled,
      activeKeyboardCount: activeKeyboards.size,
      focusedInputsCount: focusedInputs.size,
      isTouchKeyboardEnabledGlobally: state.settings.enableTouchKeyboard !== false,
      gauntletModeActive: state.gauntletModeActive,
      demoModeActive: state.demoModeActive
    };
  }, [deviceCapabilities, touchKeyboardEnabled, activeKeyboards.size, focusedInputs.size, state.settings.enableTouchKeyboard, state.gauntletModeActive, state.demoModeActive]);

  return {
    // Core functionality
    isTouchKeyboardEnabled: touchKeyboardEnabled,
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