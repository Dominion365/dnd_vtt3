/**
 * FavoriteItem.jsx
 * Individual favorite item display component
 */

import React, { useState } from 'react';
import './FavoriteItem.css';

const FavoriteItem = ({ favorite, onExecute, onRemove, onMoveUp, onMoveDown, isFirst, isLast, hotkey, editMode }) => {
  const [showMenu, setShowMenu] = useState(false);

  const handleClick = () => {
    if (!editMode) {
      onExecute(favorite);
    }
  };

  const handleRightClick = (e) => {
    e.preventDefault();
    setShowMenu(!showMenu);
  };

  const handleRemove = () => {
    setShowMenu(false);
    onRemove(favorite.id);
  };

  const handleMoveUp = () => {
    setShowMenu(false);
    onMoveUp(favorite.id);
  };

  const handleMoveDown = () => {
    setShowMenu(false);
    onMoveDown(favorite.id);
  };

  // Close menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = () => {
      if (showMenu) setShowMenu(false);
    };
    
    if (showMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showMenu]);

  return (
    <div className="favorite-item-container">
      {hotkey && !editMode && (
        <div className="favorite-hotkey" title={`Press ${hotkey} to trigger`}>
          {hotkey}
        </div>
      )}
      
      <button
        className={`favorite-item ${favorite.type} ${editMode ? 'edit-mode' : ''}`}
        onClick={handleClick}
        onContextMenu={handleRightClick}
        title={favorite.name}
      >
        <span className="favorite-icon">{favorite.icon}</span>
        <span className="favorite-name">{favorite.name}</span>
      </button>

      {showMenu && (
        <div className="favorite-menu">
          {!isFirst && (
            <button className="favorite-menu-item" onClick={handleMoveUp}>
              ↑ Move Up
            </button>
          )}
          {!isLast && (
            <button className="favorite-menu-item" onClick={handleMoveDown}>
              ↓ Move Down
            </button>
          )}
          <button className="favorite-menu-item danger" onClick={handleRemove}>
            ✕ Remove
          </button>
        </div>
      )}
    </div>
  );
};

export default FavoriteItem;