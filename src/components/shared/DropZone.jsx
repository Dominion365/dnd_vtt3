import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { extractItemFromDragData, getItemType } from '../../utils/itemUtils';
import './DropZone.css';

/**
 * DropZone - Enhanced drag-and-drop zone component
 *
 * Features:
 * - Enhanced visual feedback on drag over (highlight, border glow, animations)
 * - Real-time validation with type indicators
 * - Drag preview information showing what will happen when dropped
 * - Drop zone boundary highlighting with animated effects
 * - Accessibility improvements (ARIA labels, keyboard navigation)
 * - Screen reader announcements for drag events
 * - Configurable accepted types with visual feedback
 *
 * @param {Object} props
 * @param {Function} props.onDrop - Callback when valid item is dropped: (data) => void
 * @param {string[]} props.acceptedTypes - Array of accepted item types (e.g., ['item', 'weapon', 'armor'])
 * @param {string} [props.label] - Optional label to display in drop zone
 * @param {string} [props.className] - Additional CSS classes
 * @param {React.ReactNode} [props.children] - Child elements to render
 * @param {boolean} [props.disabled] - Whether the drop zone is disabled
 * @param {string} [props.dropHint] - Custom hint text for valid drops
 * @param {string} [props.invalidHint] - Custom hint text for invalid drops
 * @param {Function} [props.onValidate] - Custom validation function: (data) => boolean
 * @param {boolean} [props.showDragPreview] - Whether to show drag preview info
 */
const DropZone = ({
  onDrop,
  acceptedTypes = [],
  label,
  className = '',
  children,
  disabled = false,
  dropHint,
  invalidHint,
  onValidate,
  showDragPreview = true,
  onDragEnter,
  onDragLeave
}) => {
  const { dragSuccess, dragError, dragValidationError } = useNotifications();
  const [isDragOver, setIsDragOver] = useState(false);
  const [isValidDrag, setIsValidDrag] = useState(false);
  const [dragPreview, setDragPreview] = useState(null);
  const [validationMessage, setValidationMessage] = useState('');
  const [dropEffect, setDropEffect] = useState('none');
  const dragOperationRef = useRef(false);
  const dragDataRef = useRef(null);

  // Global drag data storage - this will be set by the drag source components
  const globalDragDataRef = useRef(null);

  // Scrollable parent cache for autoscroll
  const scrollParentRef = useRef(null);
  const scrollIntervalRef = useRef(null);

  const findScrollParent = (node) => {
    if (!node) return null;
    try {
      if (node.scrollHeight > node.clientHeight &&
        (window.getComputedStyle(node).overflowY === 'auto' ||
          window.getComputedStyle(node).overflowY === 'scroll')) {
        return node;
      }
    } catch (e) { }
    return findScrollParent(node.parentNode) || document.documentElement;
  };

  const startAutoscroll = (direction, speed, container) => {
    if (scrollIntervalRef.current) return;
    scrollIntervalRef.current = setInterval(() => {
      if (container) {
        container.scrollTop += direction * speed;
      }
    }, 16); // ~60fps
  };

  const stopAutoscroll = () => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }
  };

  /**
   * Announce to screen readers
   */
  const announceToScreenReader = (message) => {
    // Create a temporary element for screen reader announcements
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;

    document.body.appendChild(announcement);

    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  };

  /**
   * Handle keyboard navigation for drag alternatives
   */
  const handleKeyDown = (e) => {
    if (disabled) return;

    // Space or Enter to trigger drop action for keyboard users
    if ((e.key === ' ' || e.key === 'Enter') && dragDataRef.current) {
      e.preventDefault();
      // Simulate drop for keyboard users
      const simulatedEvent = {
        dataTransfer: {
          getData: () => dragDataRef.current
        }
      };
      handleDrop(simulatedEvent);
    }
  };

  // Update global drag data ref when window.globalDragData changes
  useEffect(() => {
    const checkGlobalData = () => {
      if (window.globalDragData !== globalDragDataRef.current) {
        globalDragDataRef.current = window.globalDragData;
      }
    };

    // Check immediately and then periodically
    checkGlobalData();
    const interval = setInterval(checkGlobalData, 16);

    return () => clearInterval(interval);
  }, []);

  /**
   * Get item type display information
   */
  /**
   * Check if item type is compatible with accepted types
   * Handles 5e Tools type codes (M, R, LA, MA, HA, etc.)
   */
  const isItemTypeCompatible = (itemType, acceptedTypes) => {
    // Extract base type before pipe for complex type codes like "RG|DMG"
    const baseType = itemType ? itemType.split('|')[0] : itemType;

    // 5e Tools type code mappings
    const typeMappings = {
      // Weapon types
      'M': 'weapon',     // Melee weapon
      'R': 'weapon',     // Ranged weapon
      'W': 'weapon',     // Generic weapon
      'S': 'weapon',     // Simple weapon
      'T': 'weapon',     // Two-handed weapon
      'PS': 'weapon',    // Polearm/Spear
      'P': 'weapon',     // Polearm
      'M/S': 'weapon',   // Melee/Simple
      'M/R': 'weapon',   // Melee/Ranged
      'S/R': 'weapon',   // Simple/Ranged
      'S/M': 'weapon',   // Simple/Melee
      'R/M': 'weapon',   // Ranged/Melee
      'R/S': 'weapon',   // Ranged/Simple

      // Armor types
      'LA': 'armor',     // Light armor
      'MA': 'armor',     // Medium armor
      'HA': 'armor',     // Heavy armor
      // 'S': 'shield',     // Shield (Duplicate key, 'S' is also Simple Weapon)

      // Item categories
      'G': 'item',       // Generic item
      'ST': 'item',      // Staff
      'RD': 'item',      // Rod
      'RG': 'wondrous',  // Ring - changed to wondrous for better compatibility
      'SC': 'item',      // Scroll
      // 'P': 'item',       // Potion (Duplicate key, 'P' is also Polearm)
      'WD': 'wand',      // Wand
      'SCF': 'wondrous', // Spellcasting Focus
      'INS': 'item',     // Instrument

      // Equipment types that can be treated as items
      'A': 'adventuring gear', // Adventuring gear
      'AIR': 'wondrous', // Amulet/Insignia/Ring
      'AT': 'adventuring gear', // Artisan Tool
      'FD': 'item',      // Food/Drink
      'GS': 'item',      // Gaming Set
      'SHP': 'vehicle',  // Ship
      'TAH': 'adventuring gear', // Tack/Harness
      'VEH': 'vehicle',  // Vehicle
      'MNT': 'mount',   // Mount
      'VG': 'vehicle',   // Vehicle
      '$': 'item',       // Treasure
      '$A': 'item',      // Art Object
      '$G': 'item',      // Gemstone
      '$V': 'item',      // Valuable
      'EXP': 'item',     // Explorer/Adventurer item
      'FOOD': 'item'     // Food
    };

    const mappedType = typeMappings[baseType];

    // Check if the mapped type or original type is in accepted types
    return mappedType ? acceptedTypes.includes(mappedType) : acceptedTypes.includes(baseType);
  };

  const getItemTypeInfo = (itemType) => {
    // Handle 5e Tools type codes for display
    const typeMap = {
      'COMPENDIUM_ITEM': { icon: '🎒', label: 'Item', color: '#3b82f6' },
      'COMPENDIUM_SPELL': { icon: '🔮', label: 'Spell', color: '#8b5cf6' },
      'COMPENDIUM_FEAT': { icon: '⭐', label: 'Feat', color: '#f59e0b' },
      'COMPENDIUM_RACE': { icon: '🧝', label: 'Race', color: '#10b981' },
      'COMPENDIUM_CLASS': { icon: '⚔️', label: 'Class', color: '#ef4444' },
      'COMPENDIUM_BACKGROUND': { icon: '📜', label: 'Background', color: '#6366f1' },
      'item': { icon: '🎒', label: 'Item', color: '#3b82f6' },
      'weapon': { icon: '⚔️', label: 'Weapon', color: '#ef4444' },
      'armor': { icon: '🛡️', label: 'Armor', color: '#6b7280' },
      'shield': { icon: '🛡️', label: 'Shield', color: '#6b7280' },
      'wand': { icon: '🪄', label: 'Wand', color: '#8b5cf6' },
      'spell': { icon: '🔮', label: 'Spell', color: '#8b5cf6' },
      'feat': { icon: '⭐', label: 'Feat', color: '#f59e0b' },

      'ring': { icon: '💍', label: 'Ring', color: '#f59e0b' },
      'potion': { icon: '🧪', label: 'Potion', color: '#ef4444' },
      'scroll': { icon: '📜', label: 'Scroll', color: '#8b5cf6' },
      'ammo': { icon: '🏹', label: 'Ammuniton', color: '#ef4444' },
      'gear': { icon: '📦', label: 'Gear', color: '#6b7280' },
      'wondrous': { icon: '✨', label: 'Wondrous', color: '#8b5cf6' },

      // 5e Tools type codes
      'M': { icon: '⚔️', label: 'Melee Weapon', color: '#ef4444' },
      'R': { icon: '🏹', label: 'Ranged Weapon', color: '#ef4444' },
      'W': { icon: '⚔️', label: 'Weapon', color: '#ef4444' },
      'S': { icon: '⚔️', label: 'Simple Weapon', color: '#ef4444' },
      'T': { icon: '⚔️', label: 'Two-handed Weapon', color: '#ef4444' },
      'PS': { icon: '🔱', label: 'Polearm/Spear', color: '#ef4444' },
      'P': { icon: '🔱', label: 'Polearm', color: '#ef4444' },
      'M/S': { icon: '⚔️', label: 'Melee/Simple Weapon', color: '#ef4444' },
      'M/R': { icon: '⚔️', label: 'Melee/Ranged Weapon', color: '#ef4444' },
      'S/R': { icon: '🏹', label: 'Simple/Ranged Weapon', color: '#ef4444' },
      'S/M': { icon: '⚔️', label: 'Simple/Melee Weapon', color: '#ef4444' },
      'R/M': { icon: '🏹', label: 'Ranged/Melee Weapon', color: '#ef4444' },
      'R/S': { icon: '🏹', label: 'Ranged/Simple Weapon', color: '#ef4444' },
      'LA': { icon: '🛡️', label: 'Light Armor', color: '#6b7280' },
      'MA': { icon: '🛡️', label: 'Medium Armor', color: '#6b7280' },
      'HA': { icon: '🛡️', label: 'Heavy Armor', color: '#6b7280' },
      'G': { icon: '🎒', label: 'Item', color: '#3b82f6' },
      'ST': { icon: '🪄', label: 'Staff', color: '#8b5cf6' },
      'RD': { icon: '🔮', label: 'Rod', color: '#8b5cf6' },
      'RG': { icon: '💍', label: 'Ring', color: '#f59e0b' },
      'SC': { icon: '📜', label: 'Scroll', color: '#8b5cf6' },
      'WD': { icon: '🪄', label: 'Wand', color: '#8b5cf6' },
      'SCF': { icon: '🔮', label: 'Spellcasting Focus', color: '#8b5cf6' },
      'INS': { icon: '🎵', label: 'Instrument', color: '#3b82f6' },
      'AIR': { icon: '💍', label: 'Amulet/Insignia/Ring', color: '#f59e0b' },
      'AT': { icon: '🔧', label: 'Artisan Tool', color: '#6b7280' },
      'FD': { icon: '🍖', label: 'Food/Drink', color: '#10b981' },
      'GS': { icon: '🎲', label: 'Gaming Set', color: '#3b82f6' },
      'SHP': { icon: '⛵', label: 'Ship', color: '#0ea5e9' },
      'TAH': { icon: '🐎', label: 'Tack/Harness', color: '#8b4513' },
      'VEH': { icon: '🚗', label: 'Vehicle', color: '#6b7280' },
      'MNT': { icon: '🐴', label: 'Mount', color: '#8b4513' }
    };
    return typeMap[itemType] || { icon: '📦', label: 'Unknown', color: '#6b7280' };
  };

  /**
   * Create drag preview information
   */
  const createDragPreview = (data) => {
    try {
      const actualData = extractItemFromDragData(data);
      if (!actualData) return null;

      const itemType = getItemType(actualData);
      const itemName = actualData.name || 'Unknown Item';
      const typeInfo = getItemTypeInfo(itemType);

      return {
        name: itemName,
        type: itemType,
        typeInfo,
        level: actualData.level,
        rarity: actualData.rarity,
        school: actualData.school,
        subtype: actualData.subtype
      };
    } catch (error) {
      console.error('Error creating drag preview:', error);
      return null;
    }
  };

  /**
   * Validate if dragged item type is accepted with enhanced feedback
   */
  const validateDragType = (dataTransfer) => {
    try {
      let draggedData = dataTransfer.getData ? dataTransfer.getData('application/json') : null;
      if (!draggedData) {
        draggedData = dragDataRef.current || globalDragDataRef.current || window.globalDragData;
      }
      if (!draggedData) return false;

      const parsed = typeof draggedData === 'string' ? JSON.parse(draggedData) : draggedData;
      const item = extractItemFromDragData(parsed);

      if (!item) {
        console.warn('[DropZone] Could not extract item from payload:', parsed);
        return false;
      }

      const itemType = getItemType(item);
      // console.log(`[DropZone] validateDragType: ${item.name} -> ${itemType}`);

      // Create drag preview for display
      const preview = createDragPreview(parsed);
      setDragPreview(preview);

      // Check if dragged item type is in acceptedTypes
      if (acceptedTypes.length === 0) {
        setValidationMessage('Any item can be dropped here');
        setDropEffect('copy');
        return true;
      }

      // Use custom validation if provided
      if (onValidate) {
        const isValid = onValidate(item);
        setValidationMessage(isValid ?
          `Valid ${getItemTypeInfo(itemType).label.toLowerCase()} - Drop to add` :
          `This ${getItemTypeInfo(itemType).label.toLowerCase()} cannot be dropped here`
        );
        setDropEffect(isValid ? 'copy' : 'none');
        return isValid;
      }

      const isValid = acceptedTypes.includes(itemType) || isItemTypeCompatible(itemType, acceptedTypes);

      // Set validation message based on result
      if (isValid) {
        const typeInfo = getItemTypeInfo(itemType);
        setValidationMessage(dropHint || `Valid ${typeInfo.label.toLowerCase()} - Drop to add`);
        setDropEffect('copy');
      } else {
        const typeInfo = getItemTypeInfo(itemType);
        const acceptedTypeNames = acceptedTypes.map(t => getItemTypeInfo(t).label).join(', ');
        setValidationMessage(invalidHint || `Invalid type: ${typeInfo.label}. Accepts: ${acceptedTypeNames}`);
        setDropEffect('none');
      }

      return isValid;
    } catch (error) {
      console.error('Error validating drag type:', error);
      setValidationMessage('Invalid item data');
      setDropEffect('none');
      return false;
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    setIsDragOver(true);
    dragOperationRef.current = true;

    // Use global data if available
    const dragData = e.dataTransfer.getData('application/json') ||
      globalDragDataRef.current ||
      window.globalDragData;

    dragDataRef.current = dragData;

    // Validate the drag data
    const isValid = dragData ? validateDragType(e.dataTransfer) : false;
    setIsValidDrag(isValid);

    if (onDragEnter) {
      onDragEnter(isValid);
    }

    announceToScreenReader('Drag entered drop zone');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    // Force drag over state to be true
    if (!isDragOver) {
      setIsDragOver(true);
      dragOperationRef.current = true;

      if (!scrollParentRef.current) {
        scrollParentRef.current = findScrollParent(e.currentTarget);
      }
    }

    // Match effectAllowed for compatibility
    e.dataTransfer.dropEffect = e.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';

    // Autoscroll logic
    const scrollParent = scrollParentRef.current;
    if (scrollParent) {
      const rect = scrollParent.getBoundingClientRect();
      const mouseY = e.clientY;
      const threshold = 100; // Larger threshold for easier scrolling
      const maxSpeed = 20;

      // Adjust rect boundaries to viewport if parent is larger than viewport
      const topBoundary = Math.max(rect.top, 0);
      const bottomBoundary = Math.min(rect.bottom, window.innerHeight);

      if (mouseY < topBoundary + threshold) {
        const speed = Math.max(5, maxSpeed * (1 - (mouseY - topBoundary) / threshold));
        stopAutoscroll();
        startAutoscroll(-1, speed, scrollParent);
      } else if (mouseY > bottomBoundary - threshold) {
        const speed = Math.max(5, maxSpeed * (1 - (bottomBoundary - mouseY) / threshold));
        stopAutoscroll();
        startAutoscroll(1, speed, scrollParent);
      } else {
        stopAutoscroll();
      }
    }

    // Capture position if needed
    if (!dragPreview && (dragDataRef.current || globalDragDataRef.current)) {
      setIsValidDrag(validateDragType(e.dataTransfer));
    }
  };

  const handleDragLeave = (e) => {

    e.preventDefault();
    if (disabled) return;

    // Only reset if we're leaving the drop zone entirely
    const isLeaving = !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== e.currentTarget;

    if (isLeaving) {
      setIsDragOver(false);
      setIsValidDrag(false);
      setDragPreview(null);
      setValidationMessage('');
      setDropEffect('none');

      stopAutoscroll();
      scrollParentRef.current = null;

      if (onDragLeave) {
        onDragLeave();
      }

      // Announce to screen readers
      announceToScreenReader('Drag left drop zone');

      // Don't reset dragOperationRef immediately - give time for drop to complete
      setTimeout(() => {
        if (!isDragOver) {
          dragOperationRef.current = false;
          dragDataRef.current = null;
        }
      }, 100);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (disabled) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    if (disabled) {
      console.log('[DropZone] Drop zone is disabled, ignoring drop');
      return;
    }

    setIsDragOver(false);
    setIsValidDrag(false);
    setDragPreview(null);
    setValidationMessage('');
    setDropEffect('none');
    dragOperationRef.current = false;
    dragDataRef.current = null;

    stopAutoscroll();
    scrollParentRef.current = null;

    // Announce to screen readers
    announceToScreenReader('Item dropped');

    try {
      const draggedData = e.dataTransfer.getData('application/json');

      if (!draggedData) {
        // Try to get data from global storage as fallback
        const globalData = globalDragDataRef.current || window.globalDragData;
        if (globalData) {
          console.log('[DropZone] Using global drag data as fallback');
        } else {
          const error = 'No data found in drop event';
          console.warn(error);
          dragError('Drop Failed', error);
          announceToScreenReader('Drop failed: No data found');
          return;
        }
      }

      const parsedData = JSON.parse(draggedData || globalDragDataRef.current || window.globalDragData);

      // Extract the actual item data using shared utility
      const actualData = extractItemFromDragData(parsedData);

      if (!actualData) {
        throw new Error('Could not extract item data from drag payload');
      }

      // Use shared utility for type detection
      const itemType = getItemType(actualData);
      const itemName = actualData.name || parsedData.name || 'Unknown Item';
      const payloadType = parsedData.type; // e.g. 'COMPENDIUM_ITEM' or 'INVENTORY_ITEM'


      // Validate type or use custom validation before calling onDrop
      const isCustomValid = onValidate ? onValidate(actualData) : false;
      const isTypeCompatible = acceptedTypes.length === 0 ||
        acceptedTypes.includes(itemType) ||
        isItemTypeCompatible(itemType, acceptedTypes);

      if (!isTypeCompatible && !isCustomValid) {
        const errorMessage = `Invalid drop type: ${itemType}. Accepted types: ${acceptedTypes.join(', ')}`;
        console.warn(errorMessage);
        dragValidationError(itemType, acceptedTypes);
        announceToScreenReader(`Invalid drop type: ${itemType}`);
        return;
      }


      // Call the onDrop callback with additional context
      if (onDrop) {
        try {
          const result = onDrop(actualData, itemType, payloadType);

          // Show success notification if onDrop completed successfully
          if (result !== false) {
            dragSuccess(itemName, 'Item dropped successfully');
            announceToScreenReader(`${itemName} dropped successfully`);
          }
        } catch (error) {
          console.error('Error in onDrop callback:', error);
          dragError(itemName, error.message || 'Unknown error occurred');
          announceToScreenReader(`Drop failed: ${error.message || 'Unknown error'}`);
        }
      }
    } catch (error) {
      console.error('Error handling drop:', error);
      dragError('Drop Failed', error.message || 'Failed to process dropped item');
      announceToScreenReader('Drop failed: Invalid data format');
    }
  };

  // Add touch-specific classes for visual feedback
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const touchOverClass = isTouchDevice && isDragOver ? 'touch-over' : '';
  const touchValidClass = isTouchDevice && isDragOver && isValidDrag ? 'valid' : '';
  const touchInvalidClass = isTouchDevice && isDragOver && !isValidDrag ? 'invalid' : '';

  const dropZoneClasses = [
    'drop-zone',
    className,
    isDragOver ? 'drop-zone--drag-over' : '',
    isValidDrag ? 'drop-zone--valid' : '',
    isDragOver && !isValidDrag ? 'drop-zone--invalid' : '',
    disabled ? 'drop-zone--disabled' : '',
    dragPreview ? 'drop-zone--has-preview' : '',
    touchOverClass,
    touchValidClass,
    touchInvalidClass
  ].filter(Boolean).join(' ');

  // Add a global mouseup listener to catch any drops that don't trigger the drop event
  useEffect(() => {
    const handleGlobalMouseUp = (e) => {
      // console.log('[DropZone] GLOBAL mouseup event');

      // Be more aggressive - if we recently had a drag operation, try to handle it
      const recentlyDragged = dragOperationRef.current || isDragOver;

      if (recentlyDragged) {
        // Check if mouseup is over or near our drop zone
        const dropZone = e.target.closest('.drop-zone');
        const isOverDropZone = dropZone || isDragOver;

        // If we're not directly over a drop zone, check if we're over any element inside a drop zone
        let foundDropZone = dropZone;
        if (!foundDropZone) {
          let element = e.target;
          while (element && element !== document.body) {
            if (element.classList && element.classList.contains('drop-zone')) {
              foundDropZone = element;
              break;
            }
            element = element.parentElement;
          }
        }

        // Only handle drop if actually over a drop zone (not just recent drag)
        const shouldHandleDrop = foundDropZone;

        if (!shouldHandleDrop) {
          return;
        }

        // Try to get drag data from multiple sources in priority order
        let dragData = null;

        // 1. Try to get from event dataTransfer
        try {
          dragData = e.dataTransfer.getData('application/json');
        } catch (error) {
        }

        // 2. Fall back to stored data from drag enter
        if (!dragData && dragDataRef.current) {
          dragData = dragDataRef.current;
        }

        // 3. Fall back to global drag data (set by drag source)
        if (!dragData && globalDragDataRef.current) {
          dragData = globalDragDataRef.current;
        }

        // 4. Try to get it from all available data transfer types
        if (!dragData && e.dataTransfer && e.dataTransfer.types) {
          try {
            const allTypes = e.dataTransfer.types;

            for (const type of allTypes) {
              const data = e.dataTransfer.getData(type);
              if (data && data.startsWith('{')) {
                dragData = data;
                console.log('[DropZone] Found data in type:', type);
                break;
              }
            }
          } catch (error) {
          }
        }


        if (dragData && dragData.trim()) {
          try {
            const parsedData = JSON.parse(dragData);
            const actualData = parsedData.data || parsedData;
            const itemType = actualData.type || parsedData.type || parsedData.compendiumType || parsedData.itemType;
            const itemName = actualData.name || parsedData.name || 'Unknown Item';


            const isCustomValid = onValidate ? onValidate(actualData) : false;
            const isTypeCompatible = acceptedTypes.length === 0 ||
              acceptedTypes.includes(itemType) ||
              isItemTypeCompatible(itemType, acceptedTypes);

            if (isTypeCompatible || isCustomValid) {
              if (onDrop) {
                try {
                  const payloadType = parsedData.type;
                  console.log(`[DropZone] MouseUp drop - calling onDrop for ${itemName}. Type: ${itemType}, Payload: ${payloadType}`);

                  const result = onDrop(actualData, itemType, payloadType);

                  // Show success notification if onDrop completed successfully
                  if (result !== false) {
                    dragSuccess(itemName, 'Item dropped successfully');
                    announceToScreenReader(`${itemName} dropped successfully`);
                  }
                } catch (error) {
                  console.error('Error in onDrop callback:', error);
                  dragError(itemName, error.message || 'Unknown error occurred');
                  announceToScreenReader(`Drop failed: ${error.message || 'Unknown error'}`);
                }
              }
            } else {
              dragValidationError(itemType, acceptedTypes);
              announceToScreenReader(`Invalid drop type: ${itemType}`);
            }
          } catch (parseError) {
            console.error('Error parsing drag data:', parseError);
            dragError('Drop Failed', 'Invalid drag data format');
            announceToScreenReader('Drop failed: Invalid data format');
          }
        } else {
          dragError('Drop Failed', 'No valid drag data available');
          announceToScreenReader('Drop failed: No valid drag data available');
        }

        // Clear the drag operation
        dragOperationRef.current = false;
        dragDataRef.current = null;
        globalDragDataRef.current = null;
        setIsDragOver(false);
        setIsValidDrag(false);
        setDragPreview(null);
        setValidationMessage('');
        setDropEffect('none');
      }
    };

    document.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [acceptedTypes, onDrop, isDragOver, dragSuccess, dragError, dragValidationError, announceToScreenReader]);

  // Add global touchend listener to catch touch drops
  useEffect(() => {
    const handleGlobalTouchEnd = (e) => {
      // Always check for touch drops, regardless of recent drag state
      // This ensures we catch drops even if state got out of sync

      // Get the touch point
      const touch = e.changedTouches[0];
      if (!touch) return;

      // Check if touch ended over our drop zone
      const dropZone = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.drop-zone');
      if (!dropZone) {
        // Not over a drop zone, clean up
        dragOperationRef.current = false;
        dragDataRef.current = null;
        globalDragDataRef.current = null;
        setIsDragOver(false);
        setIsValidDrag(false);
        setDragPreview(null);
        setValidationMessage('');
        setDropEffect('none');
        return;
      }

      // Check if this is the current drop zone
      const isThisDropZone = dropZone === elementRef.current;
      if (!isThisDropZone) {
        return; // Let the other drop zone handle it
      }

      // Try to get drag data from global storage (set by touch drag source)
      const dragData = globalDragDataRef.current || window.globalDragData;

      if (!dragData) {
        // No drag data, but this might be a regular touch - ignore
        return;
      }

      try {
        const parsedData = JSON.parse(dragData);

        // Extract the actual item data using shared utility
        const actualData = extractItemFromDragData(parsedData);
        if (!actualData) return;

        // Use shared utility for type detection
        const itemType = getItemType(actualData);
        const itemName = actualData.name || parsedData.name || 'Unknown Item';

        console.log('[DropZone] Touch drop detected:', {
          touchX: touch.clientX,
          touchY: touch.clientY,
          dropZoneRect: dropZone.getBoundingClientRect(),
          itemType,
          itemName,
          acceptedTypes,
          actualData,
          parsedData
        });

        // Validate type or use custom validation
        const isCustomValid = onValidate ? onValidate(actualData) : false;
        const isTypeCompatible = acceptedTypes.length === 0 ||
          acceptedTypes.includes(itemType) ||
          isItemTypeCompatible(itemType, acceptedTypes);

        if (!isTypeCompatible && !isCustomValid) {
          dragValidationError(itemType, acceptedTypes);
          announceToScreenReader(`Invalid drop type: ${itemType}`);
          return;
        }

        // Call onDrop callback
        if (onDrop) {
          try {
            const payloadType = parsedData.type;
            console.log(`[DropZone] Touch drop - calling onDrop for ${itemName}. Type: ${itemType}, Payload: ${payloadType}`);

            const result = onDrop(actualData, itemType, payloadType);

            // Show success notification if onDrop completed successfully
            if (result !== false) {
              dragSuccess(itemName, 'Item dropped successfully');
              announceToScreenReader(`${itemName} dropped successfully`);

              // Add success visual feedback
              dropZone.classList.add('drop-zone--success');
              setTimeout(() => {
                dropZone.classList.remove('drop-zone--success');
              }, 1000);
            }
          } catch (error) {
            console.error('Error in onDrop callback:', error);
            dragError(itemName, error.message || 'Unknown error occurred');
            announceToScreenReader(`Drop failed: ${error.message || 'Unknown error'}`);
          }
        }
      } catch (parseError) {
        console.error('Error parsing drag data:', parseError);
        dragError('Drop Failed', 'Invalid drag data format');
        announceToScreenReader('Drop failed: Invalid data format');
      }

      // Clean up
      dragOperationRef.current = false;
      dragDataRef.current = null;
      globalDragDataRef.current = null;
      setIsDragOver(false);
      setIsValidDrag(false);
      setDragPreview(null);
      setValidationMessage('');
      setDropEffect('none');
    };

    document.addEventListener('touchend', handleGlobalTouchEnd);

    return () => {
      document.removeEventListener('touchend', handleGlobalTouchEnd);
    };
  }, [acceptedTypes, onDrop, dragSuccess, dragError, dragValidationError, announceToScreenReader]);

  // Touch event handlers for mobile support
  const handleTouchStart = (e) => {
    if (disabled) return;

    // Don't prevent default - allow scrolling unless we detect a drag
    const touch = e.touches[0];

    // Store initial touch position for drag detection
    if (!touchStartRef.current) {
      touchStartRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        hasMoved: false
      };
    }

    // Also check if there's global drag data available (from a DraggableItem)
    // This helps when the touch starts inside the DropZone but we need to know if a drag is active
    const hasGlobalDragData = !!(globalDragDataRef.current || window.globalDragData);
    if (hasGlobalDragData && !isDragOver) {
      // If there's global drag data and we're not already showing drag over, 
      // it means a drag operation started elsewhere
      setIsDragOver(true);
      dragOperationRef.current = true;

      // Validate immediately
      const dragData = globalDragDataRef.current || window.globalDragData;
      if (dragData) {
        try {
          const parsedData = JSON.parse(dragData);
          const actualData = parsedData.data || parsedData;
          const itemType = actualData.type || parsedData.type || parsedData.compendiumType || parsedData.itemType;

          const isValid = acceptedTypes.length === 0 ||
            acceptedTypes.includes(itemType) ||
            isItemTypeCompatible(itemType, acceptedTypes);

          setIsValidDrag(isValid);

          if (isValid) {
            const typeInfo = getItemTypeInfo(itemType);
            setValidationMessage(dropHint || `Valid ${typeInfo.label.toLowerCase()} - Drop to add`);
            setDropEffect('copy');
          } else {
            const acceptedTypeNames = acceptedTypes.map(t => getItemTypeInfo(t).label).join(', ');
            setValidationMessage(invalidHint || `Invalid type. Accepts: ${acceptedTypeNames}`);
            setDropEffect('none');
          }

          // Create preview
          const preview = createDragPreview(parsedData);
          setDragPreview(preview);
        } catch (error) {
          console.log('[DropZone] Error validating on touch start:', error);
        }
      }
    }
  };

  const handleTouchMove = (e) => {
    if (disabled) return;

    const touch = e.touches[0];
    if (!touchStartRef.current) return;

    const { startX, startY, hasMoved } = touchStartRef.current;
    const dx = Math.abs(touch.clientX - startX);
    const dy = Math.abs(touch.clientY - startY);

    // If we've moved significantly, we're in a drag operation
    if (!hasMoved && (dx > 10 || dy > 10)) {
      touchStartRef.current.hasMoved = true;

      // Prevent scrolling and show we're in drag mode
      e.preventDefault();

      // Check if we're over this drop zone
      const element = document.elementFromPoint(touch.clientX, touch.clientY);
      const isOverThisZone = element?.closest('.drop-zone') === e.currentTarget;

      if (isOverThisZone) {
        setIsDragOver(true);
        dragOperationRef.current = true;

        // Try to validate using global drag data
        const dragData = globalDragDataRef.current || window.globalDragData;
        if (dragData) {
          try {
            const parsedData = JSON.parse(dragData);
            const actualData = parsedData.data || parsedData;
            const itemType = actualData.type || parsedData.type || parsedData.compendiumType || parsedData.itemType;

            const isValid = acceptedTypes.length === 0 ||
              acceptedTypes.includes(itemType) ||
              isItemTypeCompatible(itemType, acceptedTypes);

            setIsValidDrag(isValid);

            if (isValid) {
              const typeInfo = getItemTypeInfo(itemType);
              setValidationMessage(dropHint || `Valid ${typeInfo.label.toLowerCase()} - Drop to add`);
              setDropEffect('copy');
            } else {
              const acceptedTypeNames = acceptedTypes.map(t => getItemTypeInfo(t).label).join(', ');
              setValidationMessage(invalidHint || `Invalid type. Accepts: ${acceptedTypeNames}`);
              setDropEffect('none');
            }

            // Create preview
            const preview = createDragPreview(parsedData);
            setDragPreview(preview);
          } catch (error) {
            console.log('[DropZone] Error validating touch drag:', error);
          }
        }
      }
    }

    // Update position if we're in a drag
    if (touchStartRef.current.hasMoved) {
      e.preventDefault();

      // Check if we're still over the drop zone
      const element = document.elementFromPoint(touch.clientX, touch.clientY);
      const isOverThisZone = element?.closest('.drop-zone') === e.currentTarget;

      if (isOverThisZone) {
        setIsDragOver(true);
        dragOperationRef.current = true;
      } else {
        setIsDragOver(false);
        setIsValidDrag(false);
        setDragPreview(null);
        setValidationMessage('');
        setDropEffect('none');
      }
    }
  };

  const handleTouchEnd = (e) => {
    if (disabled) return;

    // Clean up touch state
    touchStartRef.current = null;

    // If we were dragging over this zone, the global touchend handler will handle the drop
    // Just clean up our local state
    if (isDragOver) {
      setTimeout(() => {
        setIsDragOver(false);
        setIsValidDrag(false);
        setDragPreview(null);
        setValidationMessage('');
        setDropEffect('none');
      }, 100);
    }
  };

  // Add touch event listeners to child elements to ensure they don't block touch events
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Ensure child elements don't block touch events for dragging
    const preventChildInterference = (e) => {
      // If this is a touch event and we have global drag data, it's a drag operation
      const hasGlobalDragData = !!(globalDragDataRef.current || window.globalDragData);
      if (hasGlobalDragData && e.type === 'touchstart') {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    element.addEventListener('touchstart', preventChildInterference, { passive: false });

    return () => {
      if (element) {
        element.removeEventListener('touchstart', preventChildInterference);
      }
    };
  }, []);

  // Ref for touch tracking
  const touchStartRef = useRef(null);
  const elementRef = useRef(null);

  return (
    <div
      ref={elementRef}
      className={dropZoneClasses}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label || `Drop zone for ${acceptedTypes.join(', ')}`}
      aria-describedby={isDragOver ? 'drop-zone-status' : undefined}
      aria-dropeffect={dropEffect}
      style={{ touchAction: 'manipulation' }}
    >
      {label && <div className="drop-zone__label">{label}</div>}

      {/* Enhanced drag preview */}
      {showDragPreview && dragPreview && isDragOver && (
        <div className="drop-zone__preview">
          <div className="drop-zone__preview-header">
            <span
              className="drop-zone__preview-icon"
              style={{ color: dragPreview.typeInfo.color }}
            >
              {dragPreview.typeInfo.icon}
            </span>
            <span className="drop-zone__preview-name">{dragPreview.name}</span>
            <span className="drop-zone__preview-type">{dragPreview.typeInfo.label}</span>
          </div>
          <div className="drop-zone__preview-details">
            {dragPreview.level !== undefined && (
              <span className="drop-zone__preview-level">Level {dragPreview.level}</span>
            )}
            {dragPreview.rarity && (
              <span className="drop-zone__preview-rarity">{dragPreview.rarity}</span>
            )}
            {dragPreview.school && (
              <span className="drop-zone__preview-school">{dragPreview.school}</span>
            )}
            {dragPreview.subtype && (
              <span className="drop-zone__preview-subtype">{dragPreview.subtype}</span>
            )}
          </div>
        </div>
      )}

      {/* Validation message */}
      {isDragOver && validationMessage && (
        <div
          id="drop-zone-status"
          className={`drop-zone__validation ${isValidDrag ? 'valid' : 'invalid'}`}
        >
          {validationMessage}
        </div>
      )}

      {children || (
        <div className="drop-zone__placeholder">
          {isDragOver
            ? (isValidDrag ? 'Drop here' : 'Invalid item type')
            : (label || 'Drop items here')
          }
        </div>
      )}
    </div>
  );
};

export default DropZone;
