import React, { useEffect, useRef } from 'react';
import './TokenContextMenu.css';
import { normalizeSizeToCode, getSizeDisplayName } from '../../config/sizeModifiers';

const TokenContextMenu = ({ position, entity, onClose, onAction, isFlipped = false }) => {
  const menuRef = useRef(null);

  // Handle clicks/taps outside the menu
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

    // Mouse + touch: canvas handlers often preventDefault() on touchstart,
    // which suppresses the synthetic mousedown, so we listen for both.
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Determine if entity is in combat
  const isInCombat = entity.inCombat || false;

  // Get current size display name
  const getCurrentSizeName = () => {
    return getSizeDisplayName(entity.size);
  };

  // Check if can make bigger
  const canMakeBigger = () => {
    const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
    const normalizedSize = normalizeSizeToCode(entity.size);
    const currentIndex = sizeOrder.indexOf(normalizedSize);
    return currentIndex >= 0 && currentIndex < sizeOrder.length - 1;
  };

  // Check if can make smaller
  const canMakeSmaller = () => {
    const sizeOrder = ['T', 'S', 'M', 'L', 'H', 'G'];
    const normalizedSize = normalizeSizeToCode(entity.size);
    const currentIndex = sizeOrder.indexOf(normalizedSize);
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
        zIndex: 10000,
        transform: `translate(-50%, -50%) ${isFlipped ? 'rotate(180deg)' : ''}`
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
            onAction('open-character-sheet');
            onClose();
          }}
        >
          Character Sheet
        </button>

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

        {/* Merchant System */}
        <button
          className="context-menu-item"
          onClick={() => {
            onAction(entity.merchantData ? 'edit-merchant' : 'mark-as-merchant');
            onClose();
          }}
        >
          {entity.merchantData ? '⚙️ Edit Merchant' : '🏪 Mark as Merchant'}
        </button>

        {entity.merchantData && (
          <button
            className="context-menu-item"
            onClick={() => {
              onAction('open-barter');
              onClose();
            }}
          >
            💰 Open Barter
          </button>
        )}

        {entity.merchantData && (
          <button
            className="context-menu-item"
            onClick={() => {
              onAction('remove-merchant');
              onClose();
            }}
          >
            ❌ Remove Merchant
          </button>
        )}

        <div className="rotation-controls">
          <div className="rotation-label">Facing Direction</div>
          <div className="rotation-grid">
            <button className="rotation-btn" onClick={() => onAction('rotate', 315)} title="Top-Left">↖</button>
            <button className="rotation-btn" onClick={() => onAction('rotate', 0)} title="Up">↑</button>
            <button className="rotation-btn" onClick={() => onAction('rotate', 45)} title="Top-Right">↗</button>
            <button className="rotation-btn" onClick={() => onAction('rotate', 270)} title="Left">←</button>
            <div className="rotation-center"></div>
            <button className="rotation-btn" onClick={() => onAction('rotate', 90)} title="Right">→</button>
            <button className="rotation-btn" onClick={() => onAction('rotate', 225)} title="Bottom-Left">↙</button>
            <button className="rotation-btn" onClick={() => onAction('rotate', 180)} title="Down">↓</button>
            <button className="rotation-btn" onClick={() => onAction('rotate', 135)} title="Bottom-Right">↘</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TokenContextMenu;
