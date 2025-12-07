/**
 * AddFavoriteDialog.jsx
 * Dialog for adding items to favorites
 */

import React, { useState, useMemo } from 'react';
import { getAvailableFavorites } from './FavoriteActions';
import './AddFavoriteDialog.css';

const AddFavoriteDialog = ({ character, onAdd, onClose }) => {
  const [category, setCategory] = useState('weapons');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  // Get available items for the selected category
  const availableItems = useMemo(() => {
    return getAvailableFavorites(character, category);
  }, [character, category]);

  // Filter items by search term
  const filteredItems = useMemo(() => {
    if (!searchTerm) return availableItems;
    
    const lower = searchTerm.toLowerCase();
    return availableItems.filter(item =>
      item.name.toLowerCase().includes(lower) ||
      item.description.toLowerCase().includes(lower)
    );
  }, [availableItems, searchTerm]);

  const handleAdd = () => {
    if (!selectedItem) return;

    // Create favorite object
    const favorite = {
      type: getCategoryType(category),
      name: selectedItem.name,
      icon: selectedItem.icon,
      targetId: selectedItem.id,
      action: getCategoryAction(category)
    };

    onAdd(favorite);
    onClose();
  };

  const getCategoryType = (cat) => {
    switch (cat) {
      case 'weapons': return 'weapon';
      case 'spells': return 'spell';
      case 'features': return 'feature';
      case 'skills': return 'skill';
      default: return 'custom';
    }
  };

  const getCategoryAction = (cat) => {
    switch (cat) {
      case 'weapons': return 'attack';
      case 'spells': return 'cast';
      case 'features': return 'use';
      case 'skills': return 'roll';
      default: return 'execute';
    }
  };

  return (
    <div className="add-favorite-dialog-overlay" onClick={onClose}>
      <div className="add-favorite-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>Add to Favorites</h2>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        <div className="dialog-body">
          {/* Category Selection */}
          <div className="form-group">
            <label htmlFor="category">Category:</label>
            <select
              id="category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSelectedItem(null);
                setSearchTerm('');
              }}
            >
              <option value="weapons">Weapons</option>
              <option value="spells">Spells</option>
              <option value="features">Features</option>
              <option value="skills">Skills</option>
            </select>
          </div>

          {/* Search */}
          <div className="form-group">
            <label htmlFor="search">Search:</label>
            <input
              id="search"
              type="text"
              placeholder="Filter items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Available Items */}
          <div className="available-items">
            <h3>Available Items:</h3>
            <div className="items-list">
              {filteredItems.length === 0 ? (
                <div className="no-items">No items available</div>
              ) : (
                filteredItems.map((item) => (
                  <label key={item.id} className="item-option">
                    <input
                      type="radio"
                      name="favorite-item"
                      checked={selectedItem?.id === item.id}
                      onChange={() => setSelectedItem(item)}
                    />
                    <span className="item-icon">{item.icon}</span>
                    <span className="item-info">
                      <span className="item-name">{item.name}</span>
                      <span className="item-description">{item.description}</span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="dialog-footer">
          <button className="cancel-button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="add-button"
            onClick={handleAdd}
            disabled={!selectedItem}
          >
            Add to Favorites
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddFavoriteDialog;