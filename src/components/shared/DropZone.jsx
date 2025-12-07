import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../../context/NotificationContext';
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
  showDragPreview = true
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
      'S': 'shield',     // Shield
      
      // Item categories
      'G': 'item',       // Generic item
      'ST': 'item',      // Staff
      'RD': 'item',      // Rod
      'RG': 'wondrous',  // Ring - changed to wondrous for better compatibility
      'SC': 'item',      // Scroll
      'P': 'item',       // Potion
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
      '$': 'treasure'   // Treasure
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
      'S': { icon: '🛡️', label: 'Shield', color: '#6b7280' },
      'G': { icon: '🎒', label: 'Item', color: '#3b82f6' },
      'ST': { icon: '🪄', label: 'Staff', color: '#8b5cf6' },
      'RD': { icon: '🔮', label: 'Rod', color: '#8b5cf6' },
      'RG': { icon: '💍', label: 'Ring', color: '#f59e0b' },
      'SC': { icon: '📜', label: 'Scroll', color: '#8b5cf6' },
      'P': { icon: '🧪', label: 'Potion', color: '#ef4444' },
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
      const actualData = data.data || data;
      const itemType = actualData.type || data.type || data.compendiumType || data.itemType;
      const itemName = actualData.name || data.name || 'Unknown Item';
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
      let draggedData = dataTransfer.getData('application/json');
      if (!draggedData) {
        draggedData = dragDataRef.current || globalDragDataRef.current || window.globalDragData;
      }
      if (!draggedData) return false;

      const data = JSON.parse(draggedData);
      
      
      // Handle compendium data structure: { type: 'COMPENDIUM_RACE', data: {...} }
      const actualData = data.data || data;
      const itemType = actualData.type || data.type || data.compendiumType || data.itemType;
      
      
      // Create drag preview for display
      const preview = createDragPreview(data);
      setDragPreview(preview);
      
      // Check if dragged item type is in acceptedTypes
      if (acceptedTypes.length === 0) {
        setValidationMessage('Any item can be dropped here');
        setDropEffect('copy');
        return true; // Accept all if no types specified
      }
      
      // Use custom validation if provided
      if (onValidate) {
        const isValid = onValidate(actualData);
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
        const acceptedTypeNames = acceptedTypes.map(t => getItemTypeInfo(t).label).join(', ');
        setValidationMessage(invalidHint || `Invalid type. Accepts: ${acceptedTypeNames}`);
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
    if (disabled) {
      return;
    }
    
    // Always set drag over state when entering
    setIsDragOver(true);
    dragOperationRef.current = true;
    
    // Announce to screen readers
    announceToScreenReader('Drag entered drop zone');
    
    // Try to get data from dataTransfer (though this often doesn't work)
    let dragData = null;
    try {
      dragData = e.dataTransfer.getData('application/json');
      } catch (error) {
      }
    
    // Use global drag data if available (set by drag source components)
    if (!dragData && globalDragDataRef.current) {
      dragData = globalDragDataRef.current;
      }
    
    // Also try window.globalDragData as a fallback
    if (!dragData && window.globalDragData) {
      dragData = window.globalDragData;
      }
    
    dragDataRef.current = dragData;
    
    // Validate the drag data
    let isValid = false;
    if (dragData) {
      try {
        const parsedData = JSON.parse(dragData);
        const actualData = parsedData.data || parsedData;
        const itemType = actualData.type || parsedData.type || parsedData.compendiumType || parsedData.itemType;
        
        
isValid = acceptedTypes.length === 0 ||
                  acceptedTypes.includes(itemType) ||
                  isItemTypeCompatible(itemType, acceptedTypes);
        
        } catch (error) {
          console.error('🔍 DropZone Debug - ERROR VALIDATING DRAG DATA:', error);
        }
    } else {
      console.log('[DropZone] No drag data available for validation');
    }
    
    setIsValidDrag(isValid);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    
    // Force drag over state to be true
    setIsDragOver(true);
    dragOperationRef.current = true;
    
    // Always set copy to ensure drop event fires reliably, validate type inside drop handler
    e.dataTransfer.dropEffect = 'copy';
    
    // Continue validation if we haven't validated yet
    if (!dragPreview && dragDataRef.current) {
      const isValid = validateDragType(e.dataTransfer);
      setIsValidDrag(isValid);
    } else if (!dragPreview && globalDragDataRef.current) {
      // Try to validate using global data
      try {
        const globalData = globalDragDataRef.current;
        if (globalData) {
          const parsedData = JSON.parse(globalData);
          const isValid = validateDragType({ getData: () => globalData });
          setIsValidDrag(isValid);
        }
      } catch (error) {
        console.log('[DropZone] Error validating global data:', error);
      }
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
      
      // Handle compendium data structure: { type: 'COMPENDIUM_ITEM', data: {...} }
      // Extract the actual item data from nested structure
      const actualData = parsedData.data || parsedData;
      const itemType = actualData.type || parsedData.type || parsedData.compendiumType || parsedData.itemType;
      const itemName = actualData.name || parsedData.name || 'Unknown Item';
      
      
      // Validate type before calling onDrop
      if (acceptedTypes.length > 0 &&
          !acceptedTypes.includes(itemType) &&
          !isItemTypeCompatible(itemType, acceptedTypes)) {
        const errorMessage = `Invalid drop type: ${itemType}. Accepted types: ${acceptedTypes.join(', ')}`;
        console.warn(errorMessage);
        dragValidationError(itemType, acceptedTypes);
        announceToScreenReader(`Invalid drop type: ${itemType}`);
        return;
      }

      
      // Call the onDrop callback with the actual item data (not the wrapper)
      if (onDrop) {
        try {
          const result = onDrop(actualData);
          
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

  const dropZoneClasses = [
    'drop-zone',
    className,
    isDragOver ? 'drop-zone--drag-over' : '',
    isValidDrag ? 'drop-zone--valid' : '',
    isDragOver && !isValidDrag ? 'drop-zone--invalid' : '',
    disabled ? 'drop-zone--disabled' : '',
    dragPreview ? 'drop-zone--has-preview' : ''
  ].filter(Boolean).join(' ');

  // Add a global mouseup listener to catch any drops that don't trigger the drop event
  useEffect(() => {
    const handleGlobalMouseUp = (e) => {
      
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
            
            
            if (acceptedTypes.length === 0 ||
                acceptedTypes.includes(itemType) ||
                isItemTypeCompatible(itemType, acceptedTypes)) {
              if (onDrop) {
                try {
                  console.log('[DropZone] Calling onDrop with:', actualData);
                  const result = onDrop(actualData);
                   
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

  return (
    <div
      className={dropZoneClasses}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label || `Drop zone for ${acceptedTypes.join(', ')}`}
      aria-describedby={isDragOver ? 'drop-zone-status' : undefined}
      aria-dropeffect={dropEffect}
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