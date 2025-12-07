import React, { useState, useRef, useEffect } from 'react';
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
  const [dragPreview, setDragPreview] = useState(null);
  const elementRef = useRef(null);
  const dragPreviewRef = useRef(null);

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

  const typeInfo = getItemTypeInfo(itemType || item?.type);

  // Create drag preview element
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
    `;

    const itemName = item?.name || 'Unknown Item';
    const itemLevel = item?.level;
    const itemRarity = item?.rarity;
    const itemSchool = item?.school;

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
          ${itemLevel !== undefined ? `<span class="draggable-item__preview-level">Level ${itemLevel}</span>` : ''}
          ${itemRarity ? `<span class="draggable-item__preview-rarity">${itemRarity}</span>` : ''}
          ${itemSchool ? `<span class="draggable-item__preview-school">${itemSchool}</span>` : ''}
        </div>
      </div>
    `;

    document.body.appendChild(preview);
    dragPreviewRef.current = preview;

    // Update preview position on mouse move
    const updatePreviewPosition = (e) => {
      if (dragPreviewRef.current) {
        dragPreviewRef.current.style.top = `${e.clientY + 10}px`;
        dragPreviewRef.current.style.left = `${e.clientX + 10}px`;
      }
    };

    document.addEventListener('mousemove', updatePreviewPosition);
    document.addEventListener('touchmove', updatePreviewPosition);

    return () => {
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

    // Clear global drag data
    window.globalDragData = null;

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

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;
    
    // Space or Enter to start drag for keyboard users
    if ((e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      
      // Create a simulated drag event for keyboard users
      const simulatedEvent = {
        dataTransfer: {
          setData: () => {},
          effectAllowed: 'copy',
          setDragImage: () => {}
        },
        preventDefault: () => {},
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

  const defaultTooltip = tooltip || `Drag ${item?.name || 'this item'} to add to character`;

  return (
    <div
      ref={elementRef}
      className={itemClasses}
      draggable={!disabled}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={tooltip || ''}
      aria-describedby={showTooltip && tooltip ? 'draggable-tooltip' : undefined}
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
      
      {/* Tooltip */}
      {showTooltip && tooltip && (
        <div
          id="draggable-tooltip"
          className="draggable-item__tooltip"
          role="tooltip"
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
        </div>
      )}
    </div>
  );
};

export default DraggableItem;