import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import './DraggableItem.css';

/**
 * DraggableItem - Enhanced draggable component with visual feedback
 *
 * Features:
 * - Enhanced drag start/end animations
 * - Visual indicators for draggable items
 * - Tooltips explaining drag behavior
 * - Accessibility improvements (ARIA labels, keyboard navigation)
 * - Drag preview elements that follow cursor
 * - Type indicators showing what type of item is being dragged
 * - Touch support for mobile devices
 *
 * @param {Object} props
 * @param {Object} props.item - The item data to be dragged
 * @param {React.ReactNode} props.children - Child elements to render
 * @param {string} [props.itemType] - Type of item (for styling/icons)
 * @param {string} [props.className] - Additional CSS classes
 * @param {Function} [props.onDragStart] - Custom drag start handler
 * @param {Function} [props.onDragEnd] - Custom drag end handler
 * @param {boolean} [props.disabled] - Whether dragging is disabled
 * @param {string} [props.tooltip] - Custom tooltip text
 * @param {boolean} [props.showDragIndicator] - Whether to show drag indicator
 */
const DraggableItem = ({
  item,
  children,
  itemType,
  className = '',
  onDragStart,
  onDragEnd,
  disabled = false,
  tooltip,
  showDragIndicator = true
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipRect, setTooltipRect] = useState(null);
  const [dragPreview, setDragPreview] = useState(null);
  const [touchDragPreview, setTouchDragPreview] = useState(null);
  const [touchDragPosition, setTouchDragPosition] = useState(null);
  const elementRef = useRef(null);
  const dragPreviewRef = useRef(null);
  const touchDragRef = useRef(null);
  const touchStartRef = useRef(null);

  // Get item type display information
  const getItemTypeInfo = (type) => {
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
      'spell': { icon: '🔮', label: 'Spell', color: '#8b5cf6' },
      'feat': { icon: '⭐', label: 'Feat', color: '#f59e0b' }
    };
    return typeMap[type] || { icon: '📦', label: 'Unknown', color: '#6b7280' };
  };

  // Get item category display (Melee Weapon, Light Armor, etc.) from 5etools type codes
  const getItemCategoryDisplay = (itemData) => {
    if (!itemData) return null;
    const typeCode = itemData.type;
    const typeMap = {
      'M': 'Melee Weapon',
      'R': 'Ranged Weapon',
      'S': 'Shield',
      'LA': 'Light Armor',
      'MA': 'Medium Armor',
      'HA': 'Heavy Armor',
      'A': 'Ammunition',
      'P': 'Potion',
      'SC': 'Scroll',
      'WD': 'Wand',
      'RD': 'Rod',
      'ST': 'Staff',
      'RG': 'Ring',
      'W': 'Wondrous Item',
      'G': 'Adventuring Gear',
      '$': 'Currency',
      'INS': 'Instrument',
      'GS': "Gaming Set",
      'AT': "Artisan's Tools",
      'T': 'Tool',
      'TAH': 'Tack and Harness',
      'TG': 'Trade Good',
      'MNT': 'Mount',
      'VEH': 'Vehicle',
      'AIR': 'Airship',
      'SHP': 'Ship',
      'EXP': 'Explosive',
      'FD': 'Food and Drink'
    };
    return typeMap[typeCode] || null;
  };

  const typeInfo = getItemTypeInfo(itemType || item?.type);

  // Create drag preview element - shows the actual score chip
  const createDragPreview = (e) => {
    if (!showDragIndicator) return;

    const preview = document.createElement('div');
    preview.className = 'draggable-item__preview';
    preview.style.cssText = `
      position: fixed;
      top: ${e.clientY + 10}px;
      left: ${e.clientX + 10}px;
      z-index: 9999;
      pointer-events: none;
      transform: translate(-50%, -50%);
      transition: none;
      background: transparent;
      border: none;
      box-shadow: none;
      padding: 0;
    `;

    // For ability score items, show the score chip
    const score = item?.score;
    const itemName = item?.name || 'Unknown Item';

    if (score !== undefined) {
      // Show score chip for ability scores
      preview.innerHTML = `
        <div class="score-chip" style="
          transform: scale(1.2);
          box-shadow: 0 0 20px rgba(218, 165, 32, 0.8);
          border: 3px solid rgba(218, 165, 32, 1);
          background: linear-gradient(135deg, #fff 0%, #f0f0f0 100%);
          font-size: 24px;
          padding: 15px 25px;
          border-radius: 8px;
          font-weight: bold;
          color: #654321;
        ">
          ${score}
        </div>
      `;
    } else {
      // Show full preview for other items
      const itemLevel = item?.level;
      const itemRarity = item?.rarity;
      const itemSchool = item?.school;
      const itemCategory = getItemCategoryDisplay(item);
      // Don't display rarity if it's "none" or empty
      const displayRarity = itemRarity && itemRarity.toLowerCase() !== 'none' ? itemRarity : null;

      preview.innerHTML = `
        <div class="draggable-item__preview-content">
          <div class="draggable-item__preview-header">
            <span class="draggable-item__preview-icon" style="color: ${typeInfo.color}">
              ${typeInfo.icon}
            </span>
            <span class="draggable-item__preview-name">${itemName}</span>
            <span class="draggable-item__preview-type">${typeInfo.label}</span>
          </div>
          <div class="draggable-item__preview-details">
            ${itemCategory ? `<span class="draggable-item__preview-category">${itemCategory}</span>` : ''}
            ${itemLevel !== undefined ? `<span class="draggable-item__preview-level">Level ${itemLevel}</span>` : ''}
            ${displayRarity ? `<span class="draggable-item__preview-rarity">${displayRarity}</span>` : ''}
            ${itemSchool ? `<span class="draggable-item__preview-school">${itemSchool}</span>` : ''}
          </div>
        </div>
      `;
    }

    document.body.appendChild(preview);
    dragPreviewRef.current = preview;

    // Update preview position on mouse move or touch move
    const updatePreviewPosition = (e) => {
      if (dragPreviewRef.current) {
        // Handle both mouse and touch events
        let clientX, clientY;
        if (e.touches && e.touches.length > 0) {
          clientX = e.touches[0].clientX;
          clientY = e.touches[0].clientY;
        } else {
          clientX = e.clientX;
          clientY = e.clientY;
        }
        dragPreviewRef.current.style.top = `${clientY + 10}px`;
        dragPreviewRef.current.style.left = `${clientX + 10}px`;
      }
    };

    // Use 'drag' event for native HTML drag (mousemove doesn't fire during drag)
    // Also listen to mousemove/touchmove for manual drag operations
    document.addEventListener('drag', updatePreviewPosition);
    document.addEventListener('mousemove', updatePreviewPosition);
    document.addEventListener('touchmove', updatePreviewPosition);

    return () => {
      document.removeEventListener('drag', updatePreviewPosition);
      document.removeEventListener('mousemove', updatePreviewPosition);
      document.removeEventListener('touchmove', updatePreviewPosition);
      if (dragPreviewRef.current) {
        document.body.removeChild(dragPreviewRef.current);
        dragPreviewRef.current = null;
      }
    };
  };

  const handleDragStart = (e) => {
    if (disabled) {
      e.preventDefault();
      return;
    }

    setIsDragging(true);

    // Create payload
    const payload = {
      type: itemType || item?.type,
      data: item
    };

    // Set drag data
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';

    // Store globally for cross-component compatibility
    window.globalDragData = JSON.stringify(payload);

    // Create visual drag preview
    const cleanupPreview = createDragPreview(e);

    // Set custom drag image (hide default)
    const dragImage = new Image();
    dragImage.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
    e.dataTransfer.setDragImage(dragImage, 0, 0);

    // Add visual feedback to source element
    if (elementRef.current) {
      elementRef.current.classList.add('draggable-item--dragging');
      elementRef.current.style.opacity = '0.5';
    }

    // Announce to screen readers
    announceToScreenReader(`Started dragging ${item?.name || 'item'}`);

    // Call custom handler
    if (onDragStart) {
      onDragStart(e, item);
    }

    // Store cleanup function for drag end
    e.target._cleanupPreview = cleanupPreview;
  };

  const handleDragEnd = (e) => {
    setIsDragging(false);

    // Remove visual feedback from source element
    if (elementRef.current) {
      elementRef.current.classList.remove('draggable-item--dragging');
      elementRef.current.style.opacity = '1';
    }

    // Clean up drag preview
    if (e.target._cleanupPreview) {
      e.target._cleanupPreview();
    }

    // Clear global drag data after a short delay to allow drop zones to read it
    setTimeout(() => {
      window.globalDragData = null;
    }, 50);

    // Announce to screen readers
    announceToScreenReader(`Stopped dragging ${item?.name || 'item'}`);

    // Call custom handler
    if (onDragEnd) {
      onDragEnd(e, item);
    }
  };

  // Announce to screen readers
  const announceToScreenReader = (message) => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;

    document.body.appendChild(announcement);

    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  };

  // Touch event handlers for mobile support
  const handleTouchStart = useCallback((e) => {
    if (disabled) {
      e.preventDefault();
      return;
    }

    // Get the touch point
    const touch = e.touches[0];
    if (!touch) return;

    // Store the touch start position and item data
    touchStartRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      hasMoved: false,
      item: item,
      itemType: itemType,
      startTime: Date.now()
    };

    // Add visual feedback immediately for touch
    if (elementRef.current) {
      elementRef.current.style.transform = 'scale(0.95)';
      elementRef.current.style.opacity = '0.8';
    }

    // Haptic feedback
    if (navigator.vibrate) {
      navigator.vibrate(20);
    }

    // Don't prevent default - allow scrolling unless we detect a drag
  }, [disabled, item, itemType]);

  const handleTouchMove = useCallback((e) => {
    if (!touchStartRef.current || disabled) return;

    const touch = e.touches[0];
    if (!touch) return;

    const { startX, startY, hasMoved, item, itemType, startTime } = touchStartRef.current;

    const dx = Math.abs(touch.clientX - startX);
    const dy = Math.abs(touch.clientY - startY);
    const dt = Date.now() - startTime;

    // Only start visual drag after threshold (3px) OR after 100ms (for slow drags)
    if (!hasMoved && (dx > 3 || dy > 3 || dt > 100)) {
      touchStartRef.current.hasMoved = true;

      // Start the drag operation
      setIsDragging(true);

      // Create touch drag preview
      if (showDragIndicator) {
        setTouchDragPreview({
          item: item,
          type: itemType || item?.type
        });
        setTouchDragPosition({ x: touch.clientX, y: touch.clientY });
      }

      // Store globally for drop zone compatibility
      const payload = {
        type: itemType || item?.type,
        data: item
      };
      window.globalDragData = JSON.stringify(payload);

      // Announce to screen readers
      announceToScreenReader(`Started dragging ${item?.name || 'item'}`);

      // Call custom handler
      if (onDragStart) {
        onDragStart(e, item);
      }

      // Add visual feedback to source element
      if (elementRef.current) {
        elementRef.current.classList.add('draggable-item--touch-dragging');
        elementRef.current.style.opacity = '0.3';
      }

      // Prevent scrolling while dragging
      e.preventDefault();
    }

    // Update position if dragging
    if (touchStartRef.current.hasMoved) {
      e.preventDefault();
      setTouchDragPosition({ x: touch.clientX, y: touch.clientY });
    }
  }, [disabled, showDragIndicator, item, itemType, onDragStart]);

  const handleTouchEnd = useCallback((e) => {
    if (!touchStartRef.current) return;

    const { hasMoved, item } = touchStartRef.current;

    // Clean up touch state
    touchStartRef.current = null;

    // Remove visual feedback from source element
    if (elementRef.current) {
      elementRef.current.classList.remove('draggable-item--touch-dragging');
      elementRef.current.style.transform = '';
      elementRef.current.style.opacity = '';
    }

    // If we were dragging, handle the drop
    if (hasMoved) {
      setIsDragging(false);
      setTouchDragPreview(null);
      setTouchDragPosition(null);

      // Clear global drag data after a short delay to allow drop zones to read it
      setTimeout(() => {
        window.globalDragData = null;
      }, 50);

      // Announce to screen readers
      announceToScreenReader(`Stopped dragging ${item?.name || 'item'}`);

      // Call custom handler
      if (onDragEnd) {
        onDragEnd(e, item);
      }
    }
  }, [onDragEnd]);

  // Add global touch listeners when touch drag is active
  useEffect(() => {
    if (touchDragPreview) {
      const handleMove = (e) => handleTouchMove(e);
      const handleEnd = (e) => handleTouchEnd(e);

      document.addEventListener('touchmove', handleMove, { passive: false });
      document.addEventListener('touchend', handleEnd);

      return () => {
        document.removeEventListener('touchmove', handleMove);
        document.removeEventListener('touchend', handleEnd);
      };
    }
  }, [touchDragPreview, handleTouchMove, handleTouchEnd]);

  // Add touch event listeners to the element
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Add touch event listeners directly to the element
    const onTouchStart = (e) => handleTouchStart(e);
    const onTouchMove = (e) => handleTouchMove(e);
    const onTouchEnd = (e) => handleTouchEnd(e);

    element.addEventListener('touchstart', onTouchStart, { passive: false });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', onTouchEnd);

    return () => {
      if (element) {
        element.removeEventListener('touchstart', onTouchStart);
        element.removeEventListener('touchmove', onTouchMove);
        element.removeEventListener('touchend', onTouchEnd);
      }
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;

    // Space or Enter to start drag for keyboard users
    if ((e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();

      // Create a simulated drag event for keyboard users
      const simulatedEvent = {
        dataTransfer: {
          setData: () => { },
          effectAllowed: 'copy',
          setDragImage: () => { }
        },
        preventDefault: () => { },
        target: elementRef.current
      };

      handleDragStart(simulatedEvent);

      // Simulate drag end after a short delay
      setTimeout(() => {
        handleDragEnd(simulatedEvent);
      }, 100);
    }
  };

  const itemClasses = [
    'draggable-item',
    className,
    disabled ? 'draggable-item--disabled' : '',
    isDragging ? 'draggable-item--dragging' : '',
    showDragIndicator ? 'draggable-item--has-indicator' : ''
  ].filter(Boolean).join(' ');

  // Prevent default context menu on long press for touch devices
  const handleContextMenu = (e) => {
    if (e.type === 'contextmenu') {
      e.preventDefault();
    }
  };

  const defaultTooltip = tooltip || `Drag ${item?.name || 'this item'} to add to character`;

  return (
    <>
      <div
        ref={elementRef}
        className={itemClasses}
        draggable={!disabled}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => {
          if (elementRef.current) {
            setTooltipRect(elementRef.current.getBoundingClientRect());
          }
          setShowTooltip(true);
        }}
        onMouseLeave={() => setShowTooltip(false)}
        onTouchStart={handleTouchStart}
        onContextMenu={handleContextMenu}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={tooltip || ''}
        aria-describedby={showTooltip && tooltip ? 'draggable-tooltip' : undefined}
        style={{
          touchAction: 'none',
          WebkitTouchCallout: 'none',
          userSelect: 'none',
          cursor: disabled ? 'not-allowed' : 'grab'
        }}
      >
        {children}

        {/* Drag indicator */}
        {showDragIndicator && !disabled && (
          <div className="draggable-item__indicator" title={tooltip || ''}>
            <div className="draggable-item__indicator-icon">
              ⋮⋮
            </div>
          </div>
        )}

      </div>

      {/* Tooltip — portaled to body so ancestor overflow:hidden / z-index stacking contexts don't clip it */}
      {showTooltip && tooltip && tooltipRect && ReactDOM.createPortal(
        <div
          id="draggable-tooltip"
          className="draggable-item__tooltip draggable-item__tooltip--portal"
          role="tooltip"
          style={{
            position: 'fixed',
            top: tooltipRect.top - 8,
            left: tooltipRect.left + tooltipRect.width / 2,
            transform: 'translate(-50%, -100%)',
            zIndex: 10001,
            pointerEvents: 'none'
          }}
        >
          <div className="draggable-item__tooltip-content">
            <div className="draggable-item__tooltip-header">
              <span
                className="draggable-item__tooltip-icon"
                style={{ color: typeInfo.color }}
              >
                {typeInfo.icon}
              </span>
              <span className="draggable-item__tooltip-title">{item?.name || 'Item'}</span>
            </div>
            <div className="draggable-item__tooltip-text">
              {defaultTooltip}
            </div>
            {itemType && (
              <div className="draggable-item__tooltip-type">
                Type: {typeInfo.label}
              </div>
            )}
          </div>
          <div className="draggable-item__tooltip-arrow"></div>
        </div>,
        document.body
      )}

      {/* Touch drag preview overlay */}
      {touchDragPreview && touchDragPosition && ReactDOM.createPortal(
        (() => {
          // Compute typeInfo from the stored preview type
          const previewTypeInfo = getItemTypeInfo(touchDragPreview.type);
          // Get the specific item category (Melee Weapon, Armor, etc.)
          const itemCategory = getItemCategoryDisplay(touchDragPreview.item);
          const displayLabel = itemCategory || previewTypeInfo.label;
          return (
            <div
              className="draggable-item__touch-preview"
              style={{
                position: 'fixed',
                left: touchDragPosition.x,
                top: touchDragPosition.y - 40,
                zIndex: 10000,
                pointerEvents: 'none',
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="draggable-item__preview-content fablecraft-glass-elevated" style={{
                padding: '10px 15px',
                borderRadius: '8px',
                border: `2px solid ${previewTypeInfo.color}`,
                background: 'rgba(255, 255, 255, 0.95)',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                minWidth: '150px'
              }}>
                <span style={{ fontSize: '20px' }}>{previewTypeInfo.icon}</span>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 'bold', color: '#1a1a1a', whiteSpace: 'nowrap' }}>
                    {touchDragPreview.item?.name || 'Item'}
                  </span>
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    {displayLabel}
                  </span>
                </div>
              </div>
            </div>
          );
        })(),
        document.body
      )}
    </>
  );
};

export default DraggableItem;
