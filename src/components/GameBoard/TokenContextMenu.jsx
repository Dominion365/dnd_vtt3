import React, { useEffect, useRef } from 'react';
import './TokenContextMenu.css';

const TokenContextMenu = ({ position, entity, onClose, onAction }) => {
  const menuRef = useRef(null);

  // Handle clicks outside the menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    // Add event listeners
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Determine if entity is in combat
  const isInCombat = entity.inCombat || false;

  // Get current size display name
  const getCurrentSizeName = () => {
    const sizeMap = {
      'T': 'Tiny',
      'S': 'Small',
      'M': 'Medium',
      'L': 'Large',
      'H': 'Huge',
      'G': 'Gargantuan'
    };
    return sizeMap[entity.size] || 'Medium';
  };

  // Check if can make bigger
  const canMakeBigger = () => {
    const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
    const currentIndex = sizeOrder.indexOf(entity.size);
    return currentIndex < sizeOrder.length - 1;
  };

  // Check if can make smaller
  const canMakeSmaller = () => {
    const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
    const currentIndex = sizeOrder.indexOf(entity.size);
    return currentIndex > 0;
  };

  return (
    <div
      ref={menuRef}
      className="token-context-menu"
      style={{
        position: 'absolute',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 10000
      }}
    >
      <div className="context-menu-header">
        <span className="entity-name">{entity.name || 'Token'}</span>
        <span className="entity-size">{getCurrentSizeName()}</span>
      </div>

      <div className="context-menu-items">
        <button
          className="context-menu-item"
          onClick={() => {
            onAction('remove');
            onClose();
          }}
        >
          Remove Token
        </button>

        {canMakeBigger() && (
          <button
            className="context-menu-item"
            onClick={() => {
              onAction('bigger');
              onClose();
            }}
          >
            Make Bigger
          </button>
        )}

        {canMakeSmaller() && (
          <button
            className="context-menu-item"
            onClick={() => {
              onAction('smaller');
              onClose();
            }}
          >
            Make Smaller
          </button>
        )}

        <button
          className="context-menu-item"
          onClick={() => {
            onAction(isInCombat ? 'remove-from-combat' : 'add-to-combat');
            onClose();
          }}
        >
          {isInCombat ? 'Remove from Combat' : 'Add to Combat'}
        </button>
      </div>
    </div>
  );
};

export default TokenContextMenu;
