/**
 * FavoritesBar.jsx
 * Phase 13: Enhanced Favorites System
 * 
 * Provides quick access to frequently used actions, spells, weapons, and features.
 * Players can click favorites to execute actions immediately without navigating tabs.
 * 
 * Features:
 * - Add up to 8 favorites
 * - Click to execute (attack, cast, use, roll)
 * - Right-click to manage (move, remove)
 * - Type-specific styling and icons
 * - Integrates with existing combat/spell/feature systems
 */

import React, { useState, useMemo } from 'react';
import { useGame } from '../../../context/GameContext';
import FavoriteItem from '../favorites/FavoriteItem';
import AddFavoriteDialog from '../favorites/AddFavoriteDialog';
import { executeFavorite } from '../favorites/FavoriteActions';
import { useDice } from '../../../hooks/useDice';
import useKeyboardShortcuts from '../../../hooks/useKeyboardShortcuts';
import './FavoritesBar.css';

const FavoritesBar = ({ character }) => {
  const { state, dispatch } = useGame();
  const { rollDice } = useDice();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const favorites = character.favorites || [];
  const maxFavorites = 10;

  const handleExecuteFavorite = (favorite) => {
    executeFavorite(favorite, character, dispatch, rollDice);
  };

  // Register hotkeys 1-9 and 0 for favorite slots (10 total)
  const shortcuts = useMemo(() => {
    const hotkeys = {};
    favorites.forEach((favorite, index) => {
      if (index < 10 && !state.editMode) {
        // Map index to hotkey: 0-8 map to keys 1-9, index 9 maps to key 0
        const hotkeyChar = index === 9 ? '0' : `${index + 1}`;
        hotkeys[hotkeyChar] = () => {
          // Trigger the favorite action
          console.log(`Triggered favorite ${hotkeyChar}:`, favorite.name);
          handleExecuteFavorite(favorite);
        };
      }
    });
    return hotkeys;
  }, [favorites, state.editMode]);

  useKeyboardShortcuts(shortcuts, !state.editMode && !showAddDialog);

  const handleAddFavorite = (favorite) => {
    if (favorites.length >= maxFavorites) {
      dispatch({
        type: 'ADD_LOG',
        payload: {
          message: `Cannot add more than ${maxFavorites} favorites!`,
          type: 'error',
          timestamp: Date.now()
        }
      });
      return;
    }

    dispatch({
      type: 'ADD_FAVORITE',
      payload: {
        pcId: character.id,
        favorite
      }
    });
  };

  const handleRemoveFavorite = (favoriteId) => {
    dispatch({
      type: 'REMOVE_FAVORITE',
      payload: {
        pcId: character.id,
        favoriteId
      }
    });
  };

  const handleMoveUp = (favoriteId) => {
    const index = favorites.findIndex(fav => fav.id === favoriteId);
    if (index <= 0) return;

    const newFavorites = [...favorites];
    [newFavorites[index - 1], newFavorites[index]] = [newFavorites[index], newFavorites[index - 1]];

    dispatch({
      type: 'REORDER_FAVORITES',
      payload: {
        pcId: character.id,
        favorites: newFavorites
      }
    });
  };

  const handleMoveDown = (favoriteId) => {
    const index = favorites.findIndex(fav => fav.id === favoriteId);
    if (index < 0 || index >= favorites.length - 1) return;

    const newFavorites = [...favorites];
    [newFavorites[index], newFavorites[index + 1]] = [newFavorites[index + 1], newFavorites[index]];

    dispatch({
      type: 'REORDER_FAVORITES',
      payload: {
        pcId: character.id,
        favorites: newFavorites
      }
    });
  };

  return (
    <div className="favorites-bar">
      <div className="favorites-header">
        <h3>Quick Actions</h3>
        <div className="favorites-header-actions">
          <button
            className="help-button"
            onClick={() => setShowHelp(!showHelp)}
            title="Keyboard shortcuts (1-9, 0)"
          >
            ⌨️
          </button>
          {favorites.length < maxFavorites && (
            <button
              className="add-favorite-button"
              onClick={() => setShowAddDialog(true)}
              title="Add Favorite"
            >
              +
            </button>
          )}
        </div>
      </div>

      {showHelp && (
        <div className="favorites-help-tooltip">
          <p><strong>Keyboard Shortcuts:</strong></p>
          <p>Press <kbd>1</kbd>-<kbd>9</kbd> or <kbd>0</kbd> to trigger favorites</p>
          <p className="help-note">Available in Play Mode only</p>
        </div>
      )}

      <div className="favorites-grid">
        {favorites.length === 0 ? (
          <div className="no-favorites">
            <p>No favorites yet!</p>
            <p className="hint">Click + to add quick access to your most used actions</p>
          </div>
        ) : (
          favorites
            .sort((a, b) => a.order - b.order)
            .map((favorite, index) => (
              <FavoriteItem
                key={favorite.id}
                favorite={favorite}
                onExecute={handleExecuteFavorite}
                onRemove={handleRemoveFavorite}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                isFirst={index === 0}
                isLast={index === favorites.length - 1}
                hotkey={index < 10 ? (index === 9 ? 0 : index + 1) : null}
                editMode={state.editMode}
              />
            ))
        )}
      </div>

      {showAddDialog && (
        <AddFavoriteDialog
          character={character}
          onAdd={handleAddFavorite}
          onClose={() => setShowAddDialog(false)}
        />
      )}
    </div>
  );
};

export default FavoritesBar;