import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import './CharacterListItem.css';

/**
 * CharacterListItem - Compact line item that expands to show details (Bestiary-style)
 *
 * Features:
 * - Compact line layout (60px height when collapsed)
 * - Shows name, level, class, race, and background in one line
 * - Hyphen placeholders for missing attributes
 * - Color coding for different attributes
 * - Expandable to show HP, AC, ability scores, and actions
 * - Inter font for consistent typography
 */
const CharacterListItem = ({
  character,
  isExpanded,
  onToggleExpand,
  onViewSheet,
  onExport,
  onDelete
}) => {
  const {
    id,
    name,
    level,
    race,
    class: characterClass,
    background,
    hitPoints,
    armorClass,
    token,
    portrait,
    abilityScores
  } = character;

  // Calculate ability modifiers for preview
  const getModifier = (score) => {
    const total = (score?.base || 10) + (score?.bonus || 0);
    return Math.floor((total - 10) / 2);
  };

  const formatModifier = (mod) => {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  };

  // Helper function to display hyphen for missing values
  const displayValue = (value) => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') return '-'; // Don't render objects as strings
    return value || '-';
  };

  // Helper function to get background name from object or string
  const getBackgroundName = (background) => {
    if (!background) return '';
    if (typeof background === 'string') return background;
    if (typeof background === 'object') {
      return background.name || background.trait || ''; // Try to get a displayable name
    }
    return '';
  };

  // Get color coding for different attributes
  const getLevelColor = (level) => {
    if (!level) return 'rgba(255, 255, 255, 0.6)';
    if (level <= 5) return '#4CAF50'; // Green for low levels
    if (level <= 10) return '#2196F3'; // Blue for mid levels
    if (level <= 15) return '#FF9800'; // Orange for high levels
    return '#F44336'; // Red for max levels
  };

  const getClassColor = (className) => {
    if (!className) return 'rgba(255, 255, 255, 0.6)';
    const classColors = {
      'Fighter': '#E53935',
      'Wizard': '#1E88E5',
      'Cleric': '#43A047',
      'Rogue': '#8E24AA',
      'Ranger': '#FB8C00',
      'Paladin': '#FFD600',
      'Barbarian': '#D32F2F',
      'Druid': '#00796B',
      'Monk': '#5D4037',
      'Bard': '#F57C00',
      'Sorcerer': '#7B1FA2',
      'Warlock': '#4A148C'
    };
    return classColors[className] || 'rgba(255, 255, 255, 0.6)';
  };

  const getRaceColor = (raceName) => {
    if (!raceName) return 'rgba(255, 255, 255, 0.6)';
    const raceColors = {
      'Human': '#78909C',
      'Elf': '#4CAF50',
      'Dwarf': '#795548',
      'Halfling': '#8BC34A',
      'Dragonborn': '#FF5722',
      'Gnome': '#9C27B0',
      'Half-Elf': '#4DB6AC',
      'Half-Orc': '#5D4037',
      'Tiefling': '#E91E63'
    };
    return raceColors[raceName] || 'rgba(255, 255, 255, 0.6)';
  };

  const getBackgroundColor = (backgroundName) => {
    if (!backgroundName) return 'rgba(255, 255, 255, 0.6)';
    const backgroundColors = {
      'Acolyte': '#7986CB',
      'Criminal': '#5C6BC0',
      'Folk Hero': '#26A69A',
      'Noble': '#42A5F5',
      'Sage': '#66BB6A',
      'Soldier': '#EF5350',
      'Entertainer': '#AB47BC',
      'Artisan': '#FFA726',
      'Hermit': '#8D6E63',
      'Outlander': '#78909C',
      'Charlatan': '#FF7043',
      'Urchin': '#9E9E9E'
    };
    return backgroundColors[backgroundName] || 'rgba(255, 255, 255, 0.6)';
  };

  const handleViewSheet = (e) => {
    e.stopPropagation();
    onViewSheet(id);
  };

  const handleExport = (e) => {
    e.stopPropagation();
    onExport(id);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete(id, name);
  };

  // Helper function to get co-op hero image paths
  const getCoopHeroImage = (characterClassName, characterName) => {
    if (!characterClassName) return null;

    // Special character name mappings
    const charName = characterName?.toLowerCase().trim();

    // Specific character overrides
    if (charName === 'fizwick sparklefingers') {
      return {
        portrait: '/assets/characterportraits/character_portraits_hero/illusionist_male_gnome.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/illusionist_male_gnome_token.webp'
      };
    }

    if (charName === 'kaelen shadowwalker') {
      return {
        portrait: '/assets/characterportraits/character_portraits_hero/gloomstalker_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/gloomstalker_male_human_token.webp'
      };
    }

    // Map character class names to their co-op hero image paths
    const coopHeroMap = {
      'barbarian': {
        portrait: '/assets/characterportraits/character_portraits_hero/barbarian_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/barbarian_male_human_token.webp'
      },
      'cleric': {
        portrait: '/assets/characterportraits/character_portraits_hero/cleric_male_dwarf.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/cleric_male_dwarf_token.webp'
      },
      'druid': {
        portrait: '/assets/characterportraits/character_portraits_hero/druid_male_woodelf.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/druid_male_woodelf_token.webp'
      },
      'fighter': {
        portrait: '/assets/characterportraits/character_portraits_hero/fighter_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'
      },
      'gloomstalker': {
        portrait: '/assets/characterportraits/character_portraits_hero/gloomstalker_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/gloomstalker_male_human_token.webp'
      },
      'illusionist': {
        portrait: '/assets/characterportraits/character_portraits_hero/illusionist_male_gnome.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/illusionist_male_gnome_token.webp'
      },
      'monk': {
        portrait: '/assets/characterportraits/character_portraits_hero/monk_female_drow.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/monk_female_drow_token.webp'
      },
      'paladin': {
        portrait: '/assets/characterportraits/character_portraits_hero/paladin_female_aasimar.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/paladin_female_aasimar_token.webp'
      },
      'rogue': {
        portrait: '/assets/characterportraits/character_portraits_hero/rogue_female_halfling.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/rogue_female_halfling_token.webp'
      },
      'sorcerer': {
        portrait: '/assets/characterportraits/character_portraits_hero/sorcerer_male_bluedragonborn.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/sorcerer_male_bluedragonborn_token.webp'
      },
      'wizard': {
        portrait: '/assets/characterportraits/character_portraits_hero/wizard_female_highelf.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/wizard_female_highelf_token.webp'
      }
    };

    // Also handle multi-class combinations like "Ranger/Gloom Stalker"
    const className = characterClassName.toLowerCase().trim();

    // Direct match
    if (coopHeroMap[className]) {
      return coopHeroMap[className];
    }

    // Handle multi-class with slash or dash
    const classParts = className.split(/[\/\-]/).map(part => part.trim());
    for (const part of classParts) {
      if (coopHeroMap[part]) {
        return coopHeroMap[part];
      }
    }

    // Handle partial matches for subclasses
    for (const [key, value] of Object.entries(coopHeroMap)) {
      if (className.includes(key)) {
        return value;
      }
    }

    return null;
  };

  const handleDragStart = (e) => {
    // Check if this is a co-op hero that should use the special image paths
    const coopHero = getCoopHeroImage(characterClass, name);

    // Create drag data for the map
    // We need to match what useGameBoardInput.js expects for character drops:
    // data.character with tokenImage and portraitPath
    const dragData = {
      type: 'character',
      character: {
        id: id,
        name: name,
        hp: parseInt(hitPoints?.current) || 10,
        maxHp: parseInt(hitPoints?.max) || 10,
        ac: armorClass,
        level: level,
        race: race,
        class: characterClass,
        stats: abilityScores, // Pass ability scores as stats
        tokenImage: token || coopHero?.token || portrait, // Use token first, then co-op hero token, then portrait
        portraitPath: portrait || coopHero?.portrait || token, // Use portrait first, then co-op hero portrait, then token
        framePath: '/assets/frame/token-frame-blue.png', // Default frame for PCs
        themeColor: getClassColor(characterClass) // Use class color for token theme
      }
    };

    e.dataTransfer.setData('application/json', JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = 'copy';

    // Set drag image
    const dragImage = e.currentTarget.querySelector('img') || e.currentTarget;
    if (dragImage) {
      // Offset slightly so it's under the cursor comfortably
      e.dataTransfer.setDragImage(dragImage, 25, 25);
    }
  };

  const handleDragEnd = (e) => {
    // Reset any styles if needed
  };

  // Touch and drag support for mobile devices - instantaneous version using refs
  const [showTokenPreview, setShowTokenPreview] = useState(false);
  const [tokenPreviewPos, setTokenPreviewPos] = useState({ x: 0, y: 0 });
  const portraitRef = useRef(null);

  // Use refs for all touch state to avoid stale closures
  const touchStateRef = useRef({
    startPos: null,
    isDragging: false,
    hasMoved: false
  });

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      touchStateRef.current = { startPos: null, isDragging: false, hasMoved: false };
    };
  }, []);

  // Attach touch event listeners with { passive: false } to allow preventDefault
  useEffect(() => {
    const portraitEl = portraitRef.current;
    if (!portraitEl) return;

    const onTouchStart = (e) => {
      // Only handle single touch for drag
      if (e.touches.length !== 1) return;

      e.preventDefault();
      e.stopPropagation();

      const touch = e.touches[0];

      // INSTANT: Set up drag state immediately
      touchStateRef.current = {
        startPos: { x: touch.clientX, y: touch.clientY },
        isDragging: true,  // Start dragging immediately!
        hasMoved: false
      };

      // Haptic feedback immediately
      if (navigator.vibrate) {
        navigator.vibrate(30);
      }

      // Show token preview immediately at touch position
      setShowTokenPreview(true);
      setTokenPreviewPos({ x: touch.clientX, y: touch.clientY });

      // Visual feedback on the list item
      const listItem = portraitEl.closest('.character-list-item');
      if (listItem) {
        listItem.style.opacity = '0.6';
        listItem.style.transform = 'scale(0.98)';
      }
    };

    const onTouchMove = (e) => {
      const state = touchStateRef.current;
      if (!state.startPos || !state.isDragging) return;

      e.preventDefault();
      e.stopPropagation();

      const touch = e.touches[0];
      state.hasMoved = true;

      // Update token preview position (centered on touch)
      setTokenPreviewPos({ x: touch.clientX, y: touch.clientY });
    };

    const onTouchEnd = (e) => {
      const state = touchStateRef.current;

      // Reset visual feedback on the list item
      const listItem = portraitEl.closest('.character-list-item');
      if (listItem) {
        listItem.style.opacity = '';
        listItem.style.transform = '';
      }

      // Hide token preview
      setShowTokenPreview(false);

      if (!state.startPos || !state.isDragging) {
        touchStateRef.current = { startPos: null, isDragging: false, hasMoved: false };
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const touch = e.changedTouches[0];

      // Check if dropped on game board - try multiple selectors
      const gameBoard = document.querySelector('.game-canvas') ||
        document.querySelector('.game-board-canvas') ||
        document.querySelector('#game-board') ||
        document.querySelector('.game-board');

      if (gameBoard) {
        const boardRect = gameBoard.getBoundingClientRect();
        const dropX = touch.clientX;
        const dropY = touch.clientY;

        // Check if drop is within the game board
        if (dropX >= boardRect.left && dropX <= boardRect.right &&
          dropY >= boardRect.top && dropY <= boardRect.bottom) {

          // Create the drag data
          const coopHero = getCoopHeroImage(characterClass, name);
          const dragData = {
            type: 'character',
            character: {
              id: id,
              name: name,
              hp: parseInt(hitPoints?.current) || 10,
              maxHp: parseInt(hitPoints?.max) || 10,
              ac: armorClass,
              level: level,
              race: race,
              class: characterClass,
              stats: abilityScores,
              tokenImage: token || coopHero?.token || portrait,
              portraitPath: portrait || coopHero?.portrait || token,
              framePath: '/assets/frame/token-frame-blue.png',
              themeColor: getClassColor(characterClass)
            }
          };

          // Dispatch custom event for GameBoard to handle
          const dropEvent = new CustomEvent('character-drop', {
            detail: {
              data: dragData,
              clientX: dropX,
              clientY: dropY
            }
          });

          console.log('[CharacterListItem] Touch drop dispatching character-drop event', { dropX, dropY, name });
          document.dispatchEvent(dropEvent);
        }
      }

      // Reset state
      touchStateRef.current = { startPos: null, isDragging: false, hasMoved: false };
    };

    const onTouchCancel = (e) => {
      // Reset visual feedback
      const listItem = portraitEl.closest('.character-list-item');
      if (listItem) {
        listItem.style.opacity = '';
        listItem.style.transform = '';
      }

      // Hide token preview
      setShowTokenPreview(false);

      // Reset state
      touchStateRef.current = { startPos: null, isDragging: false, hasMoved: false };
    };

    portraitEl.addEventListener('touchstart', onTouchStart, { passive: false });
    portraitEl.addEventListener('touchmove', onTouchMove, { passive: false });
    portraitEl.addEventListener('touchend', onTouchEnd, { passive: false });
    portraitEl.addEventListener('touchcancel', onTouchCancel, { passive: false });

    return () => {
      portraitEl.removeEventListener('touchstart', onTouchStart);
      portraitEl.removeEventListener('touchmove', onTouchMove);
      portraitEl.removeEventListener('touchend', onTouchEnd);
      portraitEl.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [id, name, characterClass, hitPoints, armorClass, level, race, abilityScores, token, portrait, getCoopHeroImage, getClassColor]);

  return (
    <div
      className={`character-list-item ${isExpanded ? 'expanded' : ''}`}
      style={{
        touchAction: 'pan-y',
        userSelect: 'none'
      }}
    >
      {/* Token Preview - Rendered via portal to document.body to avoid parent transform issues */}
      {showTokenPreview && tokenPreviewPos && ReactDOM.createPortal(
        <div
          className="token-preview"
          style={{
            position: 'fixed',
            left: tokenPreviewPos.x,
            top: tokenPreviewPos.y,
            transform: 'translate(-50%, -50%)',
            zIndex: 99999,
            pointerEvents: 'none',
            opacity: 0.7
          }}
        >
          {(() => {
            const coopHero = getCoopHeroImage(characterClass, name);
            const imageSrc = coopHero?.token || token || portrait;
            const themeColor = getClassColor(characterClass);

            return (
              <div className="token-preview-inner" style={{
                width: '70px',
                height: '70px',
                borderRadius: '50%',
                border: `3px solid ${themeColor}`,
                background: 'rgba(0, 0, 0, 0.6)',
                overflow: 'hidden',
                boxShadow: `0 0 25px ${themeColor}, 0 4px 15px rgba(0,0,0,0.5)`
              }}>
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '50%'
                    }}
                  />
                ) : (
                  <div className="token-preview-placeholder" style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px',
                    fontWeight: 'bold',
                    color: themeColor,
                    background: `linear-gradient(135deg, ${themeColor}40, ${themeColor}20)`
                  }}>
                    {name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
            );
          })()}
        </div>,
        document.body
      )}
      {/* Header with Full Name and Touch-Friendly Layout */}
      <div className="character-item-header" onClick={onToggleExpand}>
        {/* Token/Portrait Thumbnail - 5px bigger */}
        <div
          ref={portraitRef}
          className="character-portrait"
          draggable="true"
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          style={{
            cursor: 'grab',
            touchAction: 'none',
            userSelect: 'none',
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none'
          }}
        >
          {/* Check if this is a co-op hero with specific image paths */}
          {(() => {
            const coopHero = getCoopHeroImage(characterClass, name);
            const imageSrc = coopHero?.token || token || portrait;

            return imageSrc ? (
              <img src={imageSrc} alt={name} />
            ) : (
              <div className="portrait-placeholder">
                {name.charAt(0).toUpperCase()}
              </div>
            );
          })()}
        </div>

        {/* Character Info - Full name visible, compact details */}
        <div className="character-info">
          <div className="character-name">
            {(typeof name === 'object') ? (name.name || name.role || 'Unknown') : name}
          </div>
          <div className="character-quick-info">
            <span className="info-badge" style={{ backgroundColor: getLevelColor(level) }}>
              L{displayValue(level)}
            </span>
            <span className="info-badge" style={{ backgroundColor: getClassColor(characterClass) }}>
              {displayValue(characterClass)}
            </span>
            {race && (
              <span className="info-badge" style={{ backgroundColor: getRaceColor(race) }}>
                {displayValue(race)}
              </span>
            )}
            {background && (
              <span className="info-badge" style={{ backgroundColor: getBackgroundColor(getBackgroundName(background)) }}>
                {displayValue(getBackgroundName(background)).substring(0, 3)}
              </span>
            )}
          </div>
        </div>

        {/* View Sheet Button - positioned for easy touch */}
        <button
          className="view-sheet-button"
          onClick={handleViewSheet}
          title="Open character sheet"
        >
          📋
        </button>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="character-item-expanded">
          {/* Combat Stats */}
          <div className="combat-stats">
            <div className="stat-box">
              <div className="stat-label">HP</div>
              <div className="stat-value">
                {hitPoints?.current || 0}/{hitPoints?.max || 0}
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-label">AC</div>
              <div className="stat-value">
                {(armorClass?.total) ||
                  ((armorClass?.base || 10) + (armorClass?.bonus || 0) + (armorClass?.shield || 0))}
              </div>
            </div>
          </div>

          {/* Ability Scores Preview */}
          {abilityScores && (
            <div className="ability-preview">
              <div className="ability-score">
                <span className="ability-name">STR</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.strength))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">DEX</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.dexterity))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">CON</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.constitution))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">INT</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.intelligence))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">WIS</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.wisdom))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">CHA</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.charisma))}
                </span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="character-actions">
            <button
              className="action-button primary"
              onClick={handleViewSheet}
              title="Open character sheet"
            >
              📄 View Sheet
            </button>

            <button
              className="action-button"
              onClick={handleExport}
              title="Export character to JSON"
            >
              📥 Export
            </button>

            <button
              className="action-button danger"
              onClick={handleDelete}
              title="Delete character"
            >
              🗑️ Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharacterListItem;
