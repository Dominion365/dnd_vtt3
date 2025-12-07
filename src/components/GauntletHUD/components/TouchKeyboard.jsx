/**
 * TouchKeyboard.jsx
 * On-screen touch keyboard for text input
 * Features:
 * - Color feedback on touch
 * - Shift/Caps lock support
 * - Numbers and symbols layouts
 * - Free-floating, draggable keyboard
 * - Close button (X) in top right
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const KEYBOARD_LAYOUTS = {
  letters: [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
    ['123', 'SPACE', 'ENTER']
  ],
  numbers: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
    ['SYMBOLS', '.', ',', '?', '!', "'", 'BACKSPACE'],
    ['ABC', 'SPACE', 'ENTER']
  ],
  symbols: [
    ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='],
    ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'],
    ['123', '.', ',', '?', '!', "'", 'BACKSPACE'],
    ['ABC', 'SPACE', 'ENTER']
  ]
};

const TouchKeyboard = ({ 
  value = '', 
  onChange, 
  onSubmit, 
  onClose,
  position = 'bottom', // 'top' or 'bottom' - now used for initial positioning
  placeholder = 'Type here...',
  maxLength = 50,
  keyboardId = 'default' // Unique ID for multiple keyboards
}) => {
  const [isShiftActive, setIsShiftActive] = useState(false);
  const [isShiftLocked, setIsShiftLocked] = useState(false);
  const [layout, setLayout] = useState('letters');
  const [pressedKey, setPressedKey] = useState(null);
  const [lastShiftPress, setLastShiftPress] = useState(0);
  
  // Dragging state
  const keyboardRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [keyboardPosition, setKeyboardPosition] = useState(null);
  
  // Initialize keyboard position based on 'position' prop
  useEffect(() => {
    if (!keyboardPosition) {
      const isTop = position === 'top';
      // Center horizontally, position based on top/bottom
      const initialX = window.innerWidth / 2 - 300; // Approximate half keyboard width
      const initialY = isTop ? 50 : window.innerHeight - 350; // 350 approx keyboard height
      setKeyboardPosition({ x: Math.max(10, initialX), y: Math.max(10, initialY) });
    }
  }, [position, keyboardPosition]);
  
  // Handle drag start
  const handleDragStart = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
    const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
    
    if (keyboardRef.current) {
      const rect = keyboardRef.current.getBoundingClientRect();
      setDragOffset({
        x: clientX - rect.left,
        y: clientY - rect.top
      });
      setIsDragging(true);
    }
  }, []);
  
  // Handle drag move
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMove = (e) => {
      const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
      const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
      
      const newX = clientX - dragOffset.x;
      const newY = clientY - dragOffset.y;
      
      // Keep within viewport bounds
      const maxX = window.innerWidth - (keyboardRef.current?.offsetWidth || 600);
      const maxY = window.innerHeight - (keyboardRef.current?.offsetHeight || 300);
      
      setKeyboardPosition({
        x: Math.max(0, Math.min(maxX, newX)),
        y: Math.max(0, Math.min(maxY, newY))
      });
    };
    
    const handleEnd = () => {
      setIsDragging(false);
    };
    
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleEnd);
    document.addEventListener('touchmove', handleMove, { passive: false });
    document.addEventListener('touchend', handleEnd);
    
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleEnd);
      document.removeEventListener('touchmove', handleMove);
      document.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging, dragOffset]);

  // Handle physical keyboard input as well
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Prevent default for specific keys to avoid double input
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleKeyPress = useCallback((key) => {
    // Visual feedback
    setPressedKey(key);
    setTimeout(() => setPressedKey(null), 100);

    switch (key) {
      case 'SHIFT':
        const now = Date.now();
        // Double tap detection for caps lock (within 300ms)
        if (now - lastShiftPress < 300 && isShiftActive && !isShiftLocked) {
          setIsShiftLocked(true);
        } else if (isShiftLocked) {
          setIsShiftActive(false);
          setIsShiftLocked(false);
        } else {
          setIsShiftActive(true);
        }
        setLastShiftPress(now);
        break;

      case 'BACKSPACE':
        onChange(value.slice(0, -1));
        break;

      case 'SPACE':
        if (value.length < maxLength) {
          onChange(value + ' ');
        }
        break;

      case 'ENTER':
        onSubmit?.(value);
        break;

      case '123':
        setLayout('numbers');
        break;

      case 'ABC':
        setLayout('letters');
        break;

      case 'SYMBOLS':
        setLayout('symbols');
        break;

      default:
        // Regular character
        if (value.length < maxLength) {
          const char = (isShiftActive || isShiftLocked) ? key.toUpperCase() : key.toLowerCase();
          onChange(value + char);
          
          // Auto-disable shift after one character (unless locked)
          if (isShiftActive && !isShiftLocked) {
            setIsShiftActive(false);
          }
        }
    }
  }, [value, onChange, onSubmit, isShiftActive, isShiftLocked, lastShiftPress, maxLength]);

  // Handle touch/click on key with proper event handling
  const handleKeyInteraction = useCallback((key, e) => {
    e.preventDefault();
    e.stopPropagation();
    handleKeyPress(key);
  }, [handleKeyPress]);

  const getKeyClass = (key) => {
    const classes = ['keyboard-key'];
    
    if (pressedKey === key) classes.push('pressed');
    if (key === 'SHIFT' && (isShiftActive || isShiftLocked)) {
      classes.push('shift-active');
      if (isShiftLocked) classes.push('shift-locked');
    }
    if (['SHIFT', 'BACKSPACE', '123', 'ABC', 'SYMBOLS'].includes(key)) classes.push('special');
    if (key === 'SPACE') classes.push('space');
    if (key === 'ENTER') classes.push('enter');
    if (key === 'BACKSPACE') classes.push('backspace');
    
    return classes.join(' ');
  };

  const getKeyDisplay = (key) => {
    switch (key) {
      case 'SHIFT': 
        if (isShiftLocked) return '⇪'; // Caps lock icon
        if (isShiftActive) return '⬆️'; // Filled arrow when active
        return '⇧'; // Outline arrow
      case 'BACKSPACE': return '⌫';
      case 'SPACE': return '';
      case 'ENTER': return '↵ Enter';
      case '123': return '123';
      case 'ABC': return 'ABC';
      case 'SYMBOLS': return '#+='
      default: 
        return (isShiftActive || isShiftLocked) ? key.toUpperCase() : key.toLowerCase();
    }
  };

  const currentLayout = KEYBOARD_LAYOUTS[layout];
  const isTop = position === 'top';
  
  // Don't render until position is set
  if (!keyboardPosition) return null;

  return createPortal(
    <div 
      className="touch-keyboard-overlay" 
      onClick={(e) => {
        e.stopPropagation();
        // Only close if clicking directly on overlay, not keyboard
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
      onTouchEnd={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          onClose?.();
        }
      }}
    >
      <div 
        ref={keyboardRef}
        className={`touch-keyboard floating ${isDragging ? 'dragging' : ''} ${isTop ? 'rotated' : ''}`}
        style={{
          position: 'fixed',
          left: `${keyboardPosition.x}px`,
          top: `${keyboardPosition.y}px`,
          transform: isTop ? 'rotate(180deg)' : 'none'
        }}
        onClick={e => e.stopPropagation()}
        onTouchEnd={e => e.stopPropagation()}
      >
        {/* Header with Drag Handle, Input Display and Close Button */}
        <div className="keyboard-header">
          {/* Drag Handle */}
          <div 
            className="keyboard-drag-handle"
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
            title="Drag to move keyboard"
          >
            ⋮≡
          </div>
          
          <div className="keyboard-input-display">
            <div className="keyboard-input-text">
              {value || <span className="keyboard-placeholder">{placeholder}</span>}
              <span className="keyboard-cursor">|</span>
            </div>
            {value && (
              <button 
                className="keyboard-clear-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange('');
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange('');
                }}
              >
                Clear
              </button>
            )}
          </div>
          
          {/* Close Button - Top Right */}
          <button 
            className="keyboard-close-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose?.();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose?.();
            }}
            title="Close keyboard"
          >
            ✕
          </button>
        </div>

        {/* Shift indicator */}
        {(isShiftActive || isShiftLocked) && (
          <div className="keyboard-shift-indicator">
            {isShiftLocked ? '🔒 CAPS LOCK' : '⬆️ SHIFT'}
          </div>
        )}

        {/* Keyboard Rows */}
        <div className="keyboard-keys">
          {currentLayout.map((row, rowIndex) => (
            <div key={rowIndex} className="keyboard-row">
              {row.map((key) => (
                <button
                  key={key}
                  className={getKeyClass(key)}
                  onClick={(e) => handleKeyInteraction(key, e)}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    setPressedKey(key);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setPressedKey(null);
                    handleKeyPress(key);
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    setPressedKey(key);
                  }}
                  onMouseUp={(e) => {
                    e.stopPropagation();
                    setPressedKey(null);
                  }}
                  type="button"
                >
                  {getKeyDisplay(key)}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TouchKeyboard;
