import React, { useState, useCallback, useMemo } from 'react';
import { XP_BY_LEVEL } from '../../models/PlayerCharacter';
import SettingsPanel from './settings/SettingsPanel';
import ImportExportPanel from './importexport/ImportExportPanel';
import { useGame } from '../../context/GameContext';
import { debugLog } from '../../utils/debugLogger';
import DropZone from '../shared/DropZone';

// Helper function to get co-op hero image paths (same as in CharacterListItem)
const getCoopHeroImage = (characterName) => {
  if (!characterName) return null;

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

  return null;
};

/**
 * PCSheetHeader - Character sheet header with name, class, XP, rest buttons
 * Phase 16: Added accessibility, performance optimization, and cleanup
 */
const PCSheetHeader = ({ character, onClose, onMinimize }) => {
  const { state, dispatch, updatePCXP, removeClassLevel, removeRace, removeBackground } = useGame();
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(character.name);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [isEditingXP, setIsEditingXP] = useState(false);
  const [editedXP, setEditedXP] = useState(character.experiencePoints || 0);

  // Handle unified drop for class, race, and background
  const handleCharacterDataDrop = useCallback((data) => {
    // Add visual feedback by temporarily showing a success state
    const dropZone = document.querySelector('.pc-sheet-character-data-dropzone');
    if (dropZone) {
      dropZone.classList.add('drop-zone--success');
      setTimeout(() => {
        dropZone.classList.remove('drop-zone--success');
      }, 1500);
    }

    console.log('🔍 PCSheetHeader Debug - handleCharacterDataDrop called with:', {
      data,
      characterId: character.id,
      characterName: character.name
    });

    if (data.type === 'COMPENDIUM_RACE' || data.type === 'race') {
      console.log('🔍 PCSheetHeader Debug - Dispatching APPLY_RACE for:', data.name);
      dispatch({
        type: 'APPLY_RACE',
        payload: {
          characterId: character.id,
          raceData: data
        }
      });
      debugLog(character, 'Race', `Applied race: ${data.name}`);
    } else if (data.type === 'COMPENDIUM_BACKGROUND' || data.type === 'background') {
      console.log('🔍 PCSheetHeader Debug - Dispatching APPLY_BACKGROUND for:', data.name);
      dispatch({
        type: 'APPLY_BACKGROUND',
        payload: {
          characterId: character.id,
          backgroundData: data
        }
      });
      debugLog(character, 'Background', `Applied background: ${data.name}`);
    } else if (data.type === 'COMPENDIUM_CLASS' || data.type === 'class') {
      console.log('🔍 PCSheetHeader Debug - Dispatching APPLY_CLASS for:', data.name);
      dispatch({
        type: 'APPLY_CLASS',
        payload: {
          characterId: character.id,
          classData: data
        }
      });
      debugLog(character, 'Class', `Applied class: ${data.name}`);
    }
  }, [character.id, dispatch]);

  // Handle XP input change with scroll wheel support
  const handleXPChange = useCallback((delta) => {
    const currentXP = editedXP === '' ? 0 : editedXP;
    const newXP = Math.max(0, currentXP + delta);
    setEditedXP(newXP);

    // Update character XP immediately
    updatePCXP(character.id, newXP);

    debugLog(character, 'XP', `Updated XP to: ${newXP}`);
  }, [character.id, editedXP, updatePCXP]);

  // Handle wheel event on XP input
  const handleXPWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1; // Scroll up = increase, down = decrease
    handleXPChange(delta);
  }, [handleXPChange]);

  // Handle removing one level from class or race
  const handleRemoveLevel = useCallback((type) => {
    if (type === 'class') {
      let promptText = "Remove 1 Class Level?";
      if (character.classes && character.classes.length > 0) {
        const cls = character.classes[0];
        if (cls.level === 1) promptText = `Remove Class ${cls.name}? This will remove all class features, proficiencies, and bonuses.`;
        else promptText = `Decrease ${cls.name} level from ${cls.level} to ${cls.level - 1}?`;
      }

      if (window.confirm(promptText)) {
        // Handle both classes array and single class/level structure
        if (character.classes && character.classes.length > 0) {
          removeClassLevel(character.id);
          debugLog(character, 'Class Level', `Removed 1 level from ${character.classes[0]?.name || 'class'}`);
        } else if (character.class) {
          removeClassLevel(character.id);
          debugLog(character, 'Class Level', `Removed 1 level from ${character.class || 'class'}`);
        }
      }
    } else if (type === 'race' && character.race) {
      if (window.confirm(`Remove Race: ${character.race.name}? This will remove all racial traits, speed bonuses, and ability score increases.`)) {
        removeRace(character.id);
        debugLog(character, 'Race', `Removed race: ${character.race.name}`);
      }
    }
  }, [character.id, character.classes, character.class, character.race, removeClassLevel, removeRace]);

  // Memoize XP calculations
  const xpData = useMemo(() => {
    const currentLevel = character.level || 1;
    const currentXP = character.experiencePoints || 0;
    const currentLevelXP = XP_BY_LEVEL[currentLevel - 1] || 0;
    const nextLevelXP = currentLevel < 20 ? XP_BY_LEVEL[currentLevel] : XP_BY_LEVEL[19];
    const xpForLevel = nextLevelXP - currentLevelXP;
    const xpProgress = currentXP - currentLevelXP;
    const xpPercentage = Math.min(100, Math.max(0, (xpProgress / xpForLevel) * 100));

    return { currentLevel, currentXP, nextLevelXP, xpPercentage };
  }, [character.level, character.experiencePoints]);

  // Handle name edit
  const handleNameClick = useCallback(() => {
    setIsEditingName(true);
  }, []);

  const handleNameBlur = useCallback(() => {
    setIsEditingName(false);
    if (editedName !== character.name) {
      dispatch({
        type: 'UPDATE_PC_NAME',
        payload: {
          characterId: character.id,
          name: editedName
        }
      });
    }
  }, [character.id, character.name, editedName, dispatch]);

  const handleNameKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      handleNameBlur();
    }
    if (e.key === 'Escape') {
      setEditedName(character.name);
      setIsEditingName(false);
    }
  }, [character.name, handleNameBlur]);

  // Handle rest buttons with character settings
  const handleShortRest = useCallback(() => {
    const characterSettings = character.settings?.character || {};
    const confirmActions = characterSettings.confirmActions || false;

    if (confirmActions) {
      if (!window.confirm('Take a short rest? This will restore some hit points and abilities.')) {
        return;
      }
    }

    dispatch({
      type: 'PC_SHORT_REST',
      payload: character.id
    });
  }, [character.id, dispatch, character.settings]);

  const handleLongRest = useCallback(() => {
    const characterSettings = character.settings?.character || {};
    const confirmActions = characterSettings.confirmActions || false;

    if (confirmActions) {
      if (!window.confirm('Take a long rest? This will restore all hit points, spell slots, and abilities.')) {
        return;
      }
    }

    dispatch({
      type: 'PC_LONG_REST',
      payload: character.id
    });
  }, [character.id, dispatch, character.settings]);

  // Handle default rest type setting
  const handleDefaultRest = useCallback(() => {
    const characterSettings = character.settings?.character || {};
    const defaultRestType = characterSettings.defaultRestType || 'short';

    if (defaultRestType === 'short') {
      handleShortRest();
    } else {
      handleLongRest();
    }
  }, [handleShortRest, handleLongRest, character.settings]);

  // Toggle inspiration
  const handleInspirationToggle = useCallback(() => {
    dispatch({
      type: 'TOGGLE_PC_INSPIRATION',
      payload: character.id
    });
  }, [character.id, dispatch]);

  // Handle import character
  const handleImport = useCallback((characterData, importMode) => {
    dispatch({
      type: 'IMPORT_PC_CHARACTER',
      payload: { characterData, mode: importMode }
    });
    debugLog(character, 'Import', `Character imported: ${characterData.name}`);
  }, [character, dispatch]);

  // Handle edit mode toggle
  const handleEditModeToggle = useCallback(() => {
    dispatch({ type: 'TOGGLE_EDIT_MODE' });
    debugLog(character, 'Edit Mode', `Edit mode ${state.editMode ? 'disabled' : 'enabled'}`);
  }, [state.editMode, dispatch]);

  // Format class display (e.g., "Fighter 3 / Wizard 2")
  const classDisplay = useMemo(() =>
    character.class
      ? `${character.class} ${character.level || 1}`
      : 'Level 1',
    [character.class, character.level]
  );

  return (
    <div className={`pc-sheet-header pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      <div className="pc-sheet-header-drag-handle">
        <div className="pc-sheet-header-top">
          {/* Character Token */}
          <div
            className="pc-sheet-token-section"
            draggable
            onDragStart={(e) => {
              // Set custom drag data for character
              e.dataTransfer.setData('application/json', JSON.stringify({
                type: 'character',
                character: {
                  id: character.id,
                  name: character.name,
                  tokenImage: character.tokenImage,
                  themeColor: character.themeColor || '#4A90E2',
                  portraitPath: character.portraitPath,
                  framePath: character.framePath,
                  hp: character.currentHp || character.hitPoints?.current || character.hp || 10,
                  maxHp: character.maxHp || character.hitPoints?.max || character.maxHp || 10,
                  isPlayer: true
                }
              }));
              e.dataTransfer.effectAllowed = 'copy';
            }}
            title="Drag to place token on map"
          >
            <div className="pc-sheet-token">
              {(() => {
                // Try multiple sources for co-op hero images
                const coopHero = getCoopHeroImage(character.name);
                const imageSrc = coopHero?.token || character.tokenImage || character.portraitPath || character.images?.token;

                return imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={`${character.name} token`}
                    className="pc-sheet-token-image"
                  />
                ) : (
                  <div className="pc-sheet-token-placeholder">
                    {character.name ? character.name.charAt(0).toUpperCase() : '?'}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Character Name - Editable */}
          <div className="pc-sheet-name-section">
            {isEditingName ? (
              <input
                type="text"
                className="pc-sheet-name-input"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                onBlur={handleNameBlur}
                onKeyDown={handleNameKeyDown}
                autoFocus
                aria-label="Edit character name"
              />
            ) : (
              <h2
                className="pc-sheet-name"
                onClick={handleNameClick}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleNameClick();
                }}
                title="Click to edit"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNameClick()}
                aria-label={`Character name: ${character.name || 'Unnamed Hero'}`}
              >
                {character.name || 'Unnamed Hero'}
              </h2>
            )}
          </div>

          {/* Unified Character Data Drop Zone - Only show in edit mode */}
          {state.editMode && (
            <div className="pc-sheet-character-data-section">
              <DropZone
                onDrop={handleCharacterDataDrop}
                acceptedTypes={['COMPENDIUM_RACE', 'COMPENDIUM_BACKGROUND', 'COMPENDIUM_CLASS']}
                className="pc-sheet-character-data-dropzone"
              >
                <div
                  className="character-data-placeholder"
                  onClick={() => {
                    // If available, open compendium or show help
                    // Currently triggering a file upload dialog as a placeholder for compendium selection
                    // or alerting the user to drag and drop
                    alert("Drag and drop a Race, Class, or Background from the Compendium to add it.");
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    // If available, open compendium or show help
                    alert("Drag and drop a Race, Class, or Background from the Compendium to add it.");
                  }}
                  title="Drag from Compendium to Add"
                  style={{ cursor: 'help' }}
                >
                  <span className="placeholder-icon">👤</span>
                  <span className="placeholder-text">Drop Class, Race, or Background</span>
                </div>
              </DropZone>
            </div>
          )}

          {/* Inspiration Toggle */}
          <button
            className={`pc-sheet-inspiration-btn ${character.inspiration ? 'active' : ''}`}
            onClick={handleInspirationToggle}
            onTouchEnd={(e) => {
              e.preventDefault();
              handleInspirationToggle();
            }}
            title="Toggle Inspiration"
            aria-label={`Inspiration ${character.inspiration ? 'active' : 'inactive'}`}
            aria-pressed={character.inspiration}
          >
            ⭐
          </button>

          {/* Import/Export Button */}
          <button
            className="pc-sheet-importexport-btn"
            onClick={() => setIsImportExportOpen(true)}
            onTouchEnd={(e) => {
              e.preventDefault();
              setIsImportExportOpen(true);
            }}
            title="Import/Export Character"
            aria-label="Import or export character data"
          >
            📦
          </button>

          {/* Manual Save Button */}
          <button
            className="pc-sheet-save-btn"
            onClick={() => {
              console.log('[DEBUG] Manual save button clicked for character:', character.name, character.id);

              try {
                // Force immediate save of all character data
                const saveData = {
                  ...character,
                  updatedAt: Date.now()
                };

                console.log('[DEBUG] Save data prepared:', saveData);

                // Get current characters from localStorage
                const savedCharacters = localStorage.getItem('dnd5e_player_characters');
                console.log('[DEBUG] Retrieved saved characters:', !!savedCharacters, savedCharacters?.length);

                let characters = savedCharacters ? JSON.parse(savedCharacters) : [];
                console.log('[DEBUG] Parsed characters array length:', characters.length);

                // Convert to Map for easier manipulation
                const characterMap = new Map(characters);

                // Update specific character
                characterMap.set(character.id, saveData);
                console.log('[DEBUG] Character updated in map, new map size:', characterMap.size);

                // Save back to localStorage
                const saveString = JSON.stringify(Array.from(characterMap.entries()));
                console.log('[DEBUG] Save string length:', saveString.length);
                localStorage.setItem('dnd5e_player_characters', saveString);
                console.log('[DEBUG] Save completed successfully');

                // Show save confirmation
                const notification = document.createElement('div');
                notification.textContent = `${character.name} saved!`;
                notification.style.cssText = `
                  position: fixed;
                  top: 20px;
                  left: 50%;
                  transform: translateX(-50%);
                  background: #4CAF50;
                  color: white;
                  padding: 8px 16px;
                  border-radius: 4px;
                  font-size: 14px;
                  font-weight: bold;
                  z-index: 10000;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                  opacity: 0;
                  transition: opacity 0.3s ease;
                `;
                document.body.appendChild(notification);

                // Fade in
                setTimeout(() => notification.style.opacity = '1', 10);

                // Fade out and remove
                setTimeout(() => {
                  if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                  }
                }, 1500);
              } catch (error) {
                console.error('[DEBUG] Error in manual save:', error);
                alert(`Save failed: ${error.message}`);
              }
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              console.log('[DEBUG] Manual save button touched for character:', character.name, character.id);

              try {
                // Force immediate save of all character data
                const saveData = {
                  ...character,
                  updatedAt: Date.now()
                };

                // Get current characters from localStorage
                const savedCharacters = localStorage.getItem('dnd5e_player_characters');
                let characters = savedCharacters ? JSON.parse(savedCharacters) : [];

                // Convert to Map for easier manipulation
                const characterMap = new Map(characters);

                // Update specific character
                characterMap.set(character.id, saveData);

                // Save back to localStorage
                const saveString = JSON.stringify(Array.from(characterMap.entries()));
                localStorage.setItem('dnd5e_player_characters', saveString);

                // Show save confirmation
                const notification = document.createElement('div');
                notification.textContent = `${character.name} saved!`;
                notification.style.cssText = `
                  position: fixed;
                  top: 20px;
                  left: 50%;
                  transform: translateX(-50%);
                  background: #4CAF50;
                  color: white;
                  padding: 8px 16px;
                  border-radius: 4px;
                  font-size: 14px;
                  font-weight: bold;
                  z-index: 10000;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                  opacity: 0;
                  transition: opacity 0.3s ease;
                `;
                document.body.appendChild(notification);

                // Fade in
                setTimeout(() => notification.style.opacity = '1', 10);

                // Fade out and remove
                setTimeout(() => {
                  if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                  }
                }, 1500);
              } catch (error) {
                console.error('[DEBUG] Error in manual save:', error);
                alert(`Save failed: ${error.message}`);
              }
            }}
            title="Save character data"
            aria-label="Save character data"
          >
            💾
          </button>

          {/* Edit Mode Toggle Button */}
          <button
            className={`edit-mode-toggle ${state.editMode ? 'active' : ''}`}
            onClick={handleEditModeToggle}
            onTouchEnd={(e) => {
              e.preventDefault();
              handleEditModeToggle();
            }}
            title={state.editMode ? 'Exit Edit Mode (🔒 Play Mode)' : 'Enter Edit Mode (🔓 Edit Mode)'}
            aria-label={state.editMode ? 'Exit edit mode' : 'Enter edit mode'}
            aria-pressed={state.editMode}
          >
            {state.editMode ? '🔓' : '🔒'}
          </button>

          {/* Settings Button */}
          <button
            className="pc-sheet-settings-btn"
            onClick={() => setIsSettingsOpen(true)}
            onTouchEnd={(e) => {
              e.preventDefault();
              setIsSettingsOpen(true);
            }}
            title="Settings"
            aria-label="Open character settings"
          >
            ⚙️
          </button>

          {/* Window Controls */}
          <div className="pc-sheet-window-controls">
            <button
              className="pc-sheet-control-btn minimize"
              onClick={onMinimize}
              onTouchEnd={(e) => {
                e.preventDefault();
                onMinimize();
              }}
              title="Minimize"
              aria-label="Minimize character sheet"
            >
              −
            </button>
            <button
              className="pc-sheet-control-btn close"
              onClick={onClose}
              onTouchEnd={(e) => {
                e.preventDefault();
                onClose();
              }}
              title="Close"
              aria-label="Close character sheet"
            >
              ×
            </button>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="pc-sheet-xp-section" aria-label={`Experience: ${xpData.currentXP} of ${xpData.nextLevelXP} XP`}>
          <div className="pc-sheet-xp-bar-container" role="progressbar" aria-valuenow={xpData.xpPercentage} aria-valuemin="0" aria-valuemax="100">
            <div
              className="pc-sheet-xp-bar-fill"
              style={{ width: `${xpData.xpPercentage}%` }}
            />
          </div>
          <div
            className={`pc-sheet-xp-text ${state.editMode ? 'editable' : ''}`}
            onClick={() => {
              if (state.editMode) {
                setEditedXP(character.experiencePoints || 0);
                setIsEditingXP(true);
              }
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              if (state.editMode) {
                setEditedXP(character.experiencePoints || 0);
                setIsEditingXP(true);
              }
            }}
            title={state.editMode ? "Click to edit XP" : ""}
          >
            {isEditingXP && state.editMode ? (
              <input
                type="number"
                className="pc-sheet-xp-input"
                value={editedXP === '' ? '' : editedXP}
                onChange={(e) => {
                  const inputValue = e.target.value;

                  // If input is empty, set to empty string
                  if (inputValue === '') {
                    setEditedXP('');
                    return;
                  }

                  const newXP = parseInt(inputValue) || 0;
                  setEditedXP(newXP);

                  // Update character XP immediately on change
                  updatePCXP(character.id, newXP);

                  debugLog(character, 'XP', `Updated XP to: ${newXP}`);
                }}
                onWheel={handleXPWheel}
                onBlur={() => setIsEditingXP(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    // Update character XP and exit edit mode
                    const finalXP = editedXP === '' ? 0 : editedXP;
                    updatePCXP(character.id, finalXP);
                    setEditedXP(finalXP);
                    setIsEditingXP(false);
                    debugLog(character, 'XP', `Updated XP to: ${finalXP}`);
                  }
                  if (e.key === 'Escape') {
                    setIsEditingXP(false);
                    setEditedXP(character.experiencePoints || 0);
                  }
                }}
                autoFocus
                min="0"
              />
            ) : (
              `${xpData.currentXP} / ${xpData.nextLevelXP} XP`
            )}
          </div>
        </div>

        {/* Rest Buttons with Character Info Display */}
        <div className="pc-sheet-rest-buttons">
          {/* Character Info Display */}
          <div className="pc-sheet-character-info">
            <div
              className={`pc-sheet-token-info ${state.editMode ? 'editable' : ''}`}
              onClick={() => {
                if (state.editMode) {
                  handleRemoveLevel('class');
                }
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                if (state.editMode) {
                  handleRemoveLevel('class');
                }
              }}
              title={state.editMode ? "Click to remove one class level" : ""}
            >
              <div className="pc-sheet-token-class">
                {character.class || 'Class'}
              </div>
              <div className="pc-sheet-token-level">
                Level {character.level || 1}
              </div>
            </div>

            {/* Race Display */}
            <div
              className={`pc-sheet-token-info ${state.editMode ? 'editable' : ''}`}
              onClick={() => {
                if (state.editMode && character.race) {
                  handleRemoveLevel('race');
                }
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                if (state.editMode && character.race) {
                  handleRemoveLevel('race');
                }
              }}
              title={state.editMode ? (character.race ? "Click to remove race" : "No race applied") : ""}
            >
              <div className="pc-sheet-token-class">
                {character.race?.name || 'Race'}
              </div>
            </div>

            {/* Background Display */}
            <div
              className={`pc-sheet-token-info ${state.editMode ? 'editable' : ''}`}
              onClick={() => {
                if (state.editMode && character.background) {
                  if (window.confirm(`Remove Background: ${character.background.name}? This will remove background features, proficiencies, and equipment.`)) {
                    removeBackground(character.id);
                    debugLog(character, 'Background', `Removed background: ${character.background.name}`);
                  }
                }
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                if (state.editMode && character.background) {
                  if (window.confirm(`Remove Background: ${character.background.name}? This will remove background features, proficiencies, and equipment.`)) {
                    removeBackground(character.id);
                    debugLog(character, 'Background', `Removed background: ${character.background.name}`);
                  }
                }
              }}
              title={state.editMode ? (character.background ? "Click to remove background" : "No background applied") : ""}
            >
              <div className="pc-sheet-token-class">
                {character.background?.name || 'Background'}
              </div>
            </div>
          </div>

          <button
            className="pc-sheet-rest-btn short"
            onClick={handleShortRest}
            onTouchEnd={(e) => {
              e.preventDefault();
              handleShortRest();
            }}
            aria-label="Take a short rest"
          >
            Short Rest
          </button>
          <button
            className="pc-sheet-rest-btn long"
            onClick={handleLongRest}
            onTouchEnd={(e) => {
              e.preventDefault();
              handleLongRest();
            }}
            aria-label="Take a long rest"
          >
            Long Rest
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      <SettingsPanel
        character={character}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Import/Export Panel */}
      <ImportExportPanel
        character={character}
        isOpen={isImportExportOpen}
        onClose={() => setIsImportExportOpen(false)}
        onImport={handleImport}
      />
    </div>
  );
};

export default PCSheetHeader;
