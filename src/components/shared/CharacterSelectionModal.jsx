import React from 'react';
import './CharacterSelectionModal.css';

/**
 * CharacterSelectionModal - Modal for selecting a character when adding items to inventory
 * 
 * @param {Object} props
 * @param {Array} props.characters - Array of character objects with id, name, level, class, etc.
 * @param {Function} props.onSelect - Callback when character is selected
 * @param {Function} props.onClose - Callback when modal is closed
 * @param {string} props.title - Modal title
 * @param {string} props.message - Message explaining what the user needs to do
 */
const CharacterSelectionModal = ({
  characters,
  onSelect,
  onClose,
  title = "Select Character",
  message = "Choose which character should receive this item:",
  maxQuantity = 1
}) => {
  const [quantity, setQuantity] = React.useState(1);

  const handleCharacterSelect = (character) => {
    onSelect(character, quantity);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  // Render the modal inline (not using portal)
  return (
    <div
      className="character-selection-modal-backdrop"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div className="character-selection-modal">
        <div className="character-selection-modal-header">
          <h3>{title}</h3>
          <button
            className="character-selection-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="character-selection-modal-content">
          <p className="character-selection-modal-message">{message}</p>

          {maxQuantity > 1 && (
            <div className="character-selection-quantity">
              <label>Quantity to give: {quantity}</label>
              <div className="quantity-controls">
                <input
                  type="range"
                  min="1"
                  max={maxQuantity}
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value))}
                />
                <input
                  type="number"
                  min="1"
                  max={maxQuantity}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(maxQuantity, parseInt(e.target.value) || 1)))}
                />
              </div>
            </div>
          )}

          <div className="character-selection-list">
            {characters.length === 0 ? (
              <div className="character-selection-empty">
                <p>No characters available</p>
              </div>
            ) : (
              characters.map((character) => (
                <div
                  key={character.id}
                  className="character-selection-item"
                  onClick={() => handleCharacterSelect(character)}
                >
                  <div className="character-selection-info">
                    <div className="character-selection-name">
                      {character.name}
                      {character.folder && (
                        <span className="character-selection-folder">
                          ({character.folder})
                        </span>
                      )}
                    </div>
                    <div className="character-selection-details">
                      Level {character.level} {character.class || 'Unknown Class'}
                      {character.race && ` • ${character.race}`}
                    </div>
                  </div>
                  <div className="character-selection-arrow">
                    →
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="character-selection-modal-footer">
          <p className="character-selection-hint">
            Click outside this window or press ESC to cancel
          </p>
        </div>
      </div>
    </div>
  );
};

export default CharacterSelectionModal;