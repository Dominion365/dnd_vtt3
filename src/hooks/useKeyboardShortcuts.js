import { useEffect, useCallback } from 'react';

/**
 * Custom hook for registering keyboard shortcuts
 * @param {Object} shortcuts - Map of key combinations to handler functions
 * @param {boolean} enabled - Whether shortcuts are currently enabled
 * @param {Array} deps - Dependency array for useCallback
 */
export function useKeyboardShortcuts(shortcuts, enabled = true, deps = []) {
  const handleKeyDown = useCallback((event) => {
    if (!enabled) return;

    // Build key combination string
    const modifiers = [];
    if (event.ctrlKey || event.metaKey) modifiers.push('ctrl');
    if (event.shiftKey) modifiers.push('shift');
    if (event.altKey) modifiers.push('alt');
    
    const key = event.key.toLowerCase();
    const combination = modifiers.length > 0 
      ? `${modifiers.join('+')}+${key}`
      : key;

    // Check if we have a handler for this combination
    const handler = shortcuts[combination];
    if (handler) {
      event.preventDefault();
      event.stopPropagation();
      handler(event);
    }
  }, [shortcuts, enabled, ...deps]);

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, enabled]);
}

export default useKeyboardShortcuts;