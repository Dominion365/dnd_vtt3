/**
 * TouchDraggablePopup Component
 * A reusable popup component that supports touch dragging and scrollable content
 */
import React, { useRef, useCallback } from 'react';
import { useTouchDraggable } from '../../hooks/useTouchDraggable';
import { useDragScroll } from '../../hooks/useDragScroll';
import './TouchDraggablePopup.css';

/**
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render inside the popup
 * @param {string} props.title - Popup title
 * @param {Function} props.onClose - Called when popup is closed
 * @param {Object} props.initialPosition - Initial position { x, y }
 * @param {boolean} props.constrainToViewport - Keep popup within viewport
 * @param {boolean} props.scrollableContent - Enable touch scrolling for content
 * @param {string} props.className - Additional CSS class
 * @param {boolean} props.showCloseButton - Show close button in header
 * @param {boolean} props.showDragHandle - Show visual drag handle indicator
 * @param {string} props.size - Popup size: 'small', 'medium', 'large', 'auto'
 * @param {boolean} props.backdrop - Show semi-transparent backdrop
 * @param {boolean} props.closeOnBackdrop - Close when backdrop is clicked/tapped
 * @param {string} props.storageKey - Key for persisting position
 */
const TouchDraggablePopup = ({
  children,
  title,
  onClose,
  initialPosition = { x: 100, y: 100 },
  constrainToViewport = true,
  scrollableContent = true,
  className = '',
  showCloseButton = true,
  showDragHandle = true,
  size = 'medium',
  backdrop = false,
  closeOnBackdrop = true,
  storageKey = null
}) => {
  const popupRef = useRef(null);
  const headerRef = useRef(null);
  const contentRef = useRef(null);

  // Make popup draggable via header
  const { position, isDragging, getPositionStyle } = useTouchDraggable({
    elementRef: popupRef,
    handleRef: headerRef,
    constrainToViewport,
    initialPosition,
    savePosition: !!storageKey,
    storageKey: storageKey || 'popup-position',
    enabled: true
  });

  // Make content scrollable with touch
  useDragScroll({
    containerRef: contentRef,
    enabled: scrollableContent,
    direction: 'vertical'
  });

  // Handle close button click/tap
  const handleClose = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  // Handle backdrop click/tap
  const handleBackdropClick = useCallback((e) => {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      e.preventDefault();
      if (onClose) {
        onClose();
      }
    }
  }, [closeOnBackdrop, onClose]);

  // Handle backdrop touch
  const handleBackdropTouch = useCallback((e) => {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      e.preventDefault();
      if (onClose) {
        onClose();
      }
    }
  }, [closeOnBackdrop, onClose]);

  const positionStyle = getPositionStyle();

  const popupContent = (
    <div
      ref={popupRef}
      className={`touch-draggable-popup ${isDragging ? 'dragging' : ''} size-${size} ${className}`}
      style={{
        ...positionStyle,
        position: backdrop ? 'relative' : 'fixed'
      }}
    >
      {/* Header / Drag Handle */}
      <div ref={headerRef} className="popup-header">
        {showDragHandle && <div className="popup-drag-indicator" />}
        {title && <h3 className="popup-title">{title}</h3>}
        {showCloseButton && (
          <button
            className="popup-close-btn"
            onClick={handleClose}
            onTouchEnd={handleClose}
            aria-label="Close popup"
          >
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path
                fill="currentColor"
                d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Scrollable Content */}
      <div ref={contentRef} className="popup-content">
        {children}
      </div>
    </div>
  );

  // Wrap in backdrop if needed
  if (backdrop) {
    return (
      <div
        className="popup-backdrop"
        onClick={handleBackdropClick}
        onTouchEnd={handleBackdropTouch}
      >
        {popupContent}
      </div>
    );
  }

  return popupContent;
};

/**
 * Modal variant - centered, with backdrop
 */
export const TouchModal = ({
  children,
  title,
  onClose,
  className = '',
  size = 'medium',
  showCloseButton = true,
  scrollableContent = true
}) => {
  const contentRef = useRef(null);

  useDragScroll({
    containerRef: contentRef,
    enabled: scrollableContent,
    direction: 'vertical'
  });

  const handleBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget && onClose) {
      onClose();
    }
  }, [onClose]);

  const handleClose = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  return (
    <div
      className="touch-modal-backdrop"
      onClick={handleBackdropClick}
      onTouchEnd={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          if (onClose) onClose();
        }
      }}
    >
      <div className={`touch-modal size-${size} ${className}`}>
        {/* Header */}
        <div className="modal-header">
          {title && <h3 className="modal-title">{title}</h3>}
          {showCloseButton && (
            <button
              className="modal-close-btn"
              onClick={handleClose}
              onTouchEnd={handleClose}
              aria-label="Close modal"
            >
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path
                  fill="currentColor"
                  d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Content */}
        <div ref={contentRef} className="modal-content">
          {children}
        </div>
      </div>
    </div>
  );
};

/**
 * SlideOutPanel - slides in from a direction with swipe-to-close
 */
export const TouchSlideOutPanel = ({
  children,
  title,
  onClose,
  direction = 'right', // 'left', 'right', 'top', 'bottom'
  className = '',
  scrollableContent = true,
  swipeToClose = true
}) => {
  const panelRef = useRef(null);
  const contentRef = useRef(null);
  const [swipeOffset, setSwipeOffset] = React.useState(0);
  const touchStartRef = useRef(null);

  useDragScroll({
    containerRef: contentRef,
    enabled: scrollableContent,
    direction: 'vertical'
  });

  const handleTouchStart = useCallback((e) => {
    if (!swipeToClose) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  }, [swipeToClose]);

  const handleTouchMove = useCallback((e) => {
    if (!swipeToClose || !touchStartRef.current) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;

    let offset = 0;
    let isCorrectDirection = false;

    switch (direction) {
      case 'right':
        offset = Math.max(0, deltaX);
        isCorrectDirection = deltaX > 0;
        break;
      case 'left':
        offset = Math.max(0, -deltaX);
        isCorrectDirection = deltaX < 0;
        break;
      case 'bottom':
        offset = Math.max(0, deltaY);
        isCorrectDirection = deltaY > 0;
        break;
      case 'top':
        offset = Math.max(0, -deltaY);
        isCorrectDirection = deltaY < 0;
        break;
    }

    if (isCorrectDirection) {
      setSwipeOffset(offset);
    }
  }, [swipeToClose, direction]);

  const handleTouchEnd = useCallback(() => {
    if (swipeOffset > 100 && onClose) {
      onClose();
    }
    setSwipeOffset(0);
    touchStartRef.current = null;
  }, [swipeOffset, onClose]);

  const handleClose = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  // Calculate transform based on direction and swipe offset
  const getTransform = () => {
    switch (direction) {
      case 'right':
        return `translateX(${swipeOffset}px)`;
      case 'left':
        return `translateX(-${swipeOffset}px)`;
      case 'bottom':
        return `translateY(${swipeOffset}px)`;
      case 'top':
        return `translateY(-${swipeOffset}px)`;
      default:
        return 'none';
    }
  };

  return (
    <div className="slide-out-backdrop" onClick={handleClose}>
      <div
        ref={panelRef}
        className={`touch-slide-out-panel direction-${direction} ${className}`}
        style={{
          transform: getTransform(),
          opacity: 1 - swipeOffset / 200
        }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Header */}
        <div className="slide-out-header">
          <div className="slide-out-drag-indicator" />
          {title && <h3 className="slide-out-title">{title}</h3>}
          <button
            className="slide-out-close-btn"
            onClick={handleClose}
            onTouchEnd={handleClose}
            aria-label="Close panel"
          >
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path
                fill="currentColor"
                d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div ref={contentRef} className="slide-out-content">
          {children}
        </div>
      </div>
    </div>
  );
};

export default TouchDraggablePopup;
