import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGame } from '../../../context/GameContext';
import { useCharactermancer } from '../../Charactermancer/CharactermancerContext';
import { useDragScroll } from '../../../hooks/useDragScroll';
import {
  loadCharacterListFromLocalStorage,
  saveCharacterListToLocalStorage,
  loadCharacterFromLocalStorage,
  saveCharacterData,
  deleteCharacter,
  createBlankCharacter,
  filterCharacters,
  sortCharacters,
  groupCharactersByFolder,
  DEFAULT_FOLDERS,
  importCharacter,
  exportCharacter
} from '../../../utils/characterStorage';
import CharacterListItem from './CharacterListItem';
import CharacterFolderTree from './CharacterFolderTree';
import CharacterFilterPanel from './CharacterFilterPanel';
import './CharacterPanel.css';

/**
 * CharacterPanel - Main character management component
 * 
 * Displays character list with folders, provides tools for:
 * - Creating blank characters
 * - Launching Charactermancer
 * - Importing/Exporting characters
 * - Filtering and sorting
 * - Dragging to map as tokens
 */
const CharacterPanel = () => {
  const { dispatch } = useGame();
  const { actions: charactermancerActions } = useCharactermancer();

  // Character list state
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI state
  const [expandedCharacter, setExpandedCharacter] = useState(null);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState({});
  const characterListRef = useRef(null);

  // Sort & filter state
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  // Move drag-to-scroll initialization after all refs are declared
  // This will be initialized after characterListRef is declared
  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    class: 'all',
    race: 'all',
    background: 'all',
    levelMin: null,
    levelMax: null
  });

  // Initialize drag-to-scroll for character list (after characterListRef declaration)
  const characterListScroll = useDragScroll({
    containerRef: characterListRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    direction: 'vertical', // Only allow vertical scrolling, disable horizontal panning
    onDragStart: () => { },
    onDragEnd: () => { }
  });

  // Load characters on mount
  useEffect(() => {
    loadCharacters();
  }, []);

  // Listen for storage changes to refresh character list when characters are updated
  useEffect(() => {
    const handleStorageChange = (e) => {
      // Check if the change is related to character data
      if (e.key && (e.key.startsWith('vtt_character_') || e.key === 'dnd5e_player_characters')) {
        // A character was updated, refresh the list
        loadCharacters();
      }
    };

    // Add storage event listener
    window.addEventListener('storage', handleStorageChange);

    // Cleanup on unmount
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const loadCharacters = () => {
    try {
      setLoading(true);

      // Try to load from characterStorage first
      let characterList = loadCharacterListFromLocalStorage();

      // If no characters found, try to load from GameContext storage
      if (characterList.length === 0) {
        const savedCharacters = localStorage.getItem('dnd5e_player_characters');
        if (savedCharacters) {
          try {
            const parsedCharacters = JSON.parse(savedCharacters);
            // Filter out internal markers like __NEEDS_COOP_HEROES__
            const validCharacters = parsedCharacters.filter(([id, character]) =>
              id && !id.startsWith('__') && character && character.name
            );
            characterList = validCharacters.map(([id, character]) => ({
              id: character.id,
              name: character.name,
              type: character.type,
              folder: character.folder || (character.type === 'PC' ? 'Player Characters' : 'NPCs'),
              level: character.level,
              race: character.race,
              class: character.class,
              background: character.background,
              portrait: character.portrait || (character.images && character.images.portrait),
              token: character.token || (character.images && character.images.token),
              hitPoints: character.hitPoints || {
                current: character.hp || 10,
                max: character.hpMax || 10,
                temp: 0
              },
              armorClass: character.armorClass || {
                base: character.ac || 10,
                shield: 0,
                bonus: 0
              },
              abilityScores: character.abilityScores,
              createdAt: character.createdAt,
              updatedAt: character.updatedAt
            }));
          } catch (e) {
            console.error('[CharacterPanel] Failed to parse GameContext characters:', e);
          }
        }
      }

      setCharacters(characterList);
    } catch (error) {
      console.error('[CharacterPanel] Failed to load characters:', error);
      setCharacters([]);
    } finally {
      setLoading(false);
    }
  };

  // Filtered and sorted characters
  const processedCharacters = useMemo(() => {
    let result = [...characters];

    // Apply filters
    result = filterCharacters(result, filters);

    // Apply sorting
    result = sortCharacters(result, sortBy, sortOrder);

    return result;
  }, [characters, filters, sortBy, sortOrder]);

  // Group by folders
  const groupedCharacters = useMemo(() => {
    return groupCharactersByFolder(processedCharacters);
  }, [processedCharacters]);

  // Handle create blank character
  const handleCreateBlank = () => {
    const name = prompt('Enter character name:');
    if (!name) return;

    const type = confirm('Is this a Player Character? (Cancel for NPC)') ? 'PC' : 'NPC';

    const newCharacter = createBlankCharacter({ name, type });
    saveCharacterData(newCharacter).then(() => {
      loadCharacters();

      // Add character to GameContext's playerCharacters
      dispatch({
        type: 'ADD_PLAYER_CHARACTER',
        payload: newCharacter
      });

      // Open character sheet in pop-out window
      dispatch({
        type: 'OPEN_PC_SHEET',
        payload: { characterId: newCharacter.id, initialTab: 'details' }
      });
    });
  };

  // Handle launch Charactermancer
  const handleLaunchCharactermancer = () => {
    charactermancerActions.startCharactermancer();
  };

  // Handle import character
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const importData = JSON.parse(event.target.result);
          // const { importCharacter } = require('../../../utils/characterStorage');
          const character = importCharacter(importData);

          saveCharacterData(character).then(() => {
            loadCharacters();
            alert(`Character "${character.name}" imported successfully!`);
          });
        } catch (error) {
          console.error('[CharacterPanel] Import failed:', error);
          alert('Failed to import character. Please check the file format.');
        }
      };
      reader.readAsText(file);
    };

    input.click();
  };

  // Handle export character
  const handleExport = (characterId) => {
    const character = loadCharacterFromLocalStorage(characterId);
    if (!character) {
      alert('Character not found');
      return;
    }

    // const { exportCharacter } = require('../../../utils/characterStorage');
    const exportData = exportCharacter(character);

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${character.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handle delete character
  const handleDelete = (characterId, characterName) => {
    if (!confirm(`Are you sure you want to delete "${characterName}"?`)) {
      return;
    }

    deleteCharacter(characterId).then(() => {
      loadCharacters();
      if (expandedCharacter === characterId) {
        setExpandedCharacter(null);
      }
    });
  };

  // Handle view character sheet
  const handleViewSheet = (characterId) => {
    // Load character from GameContext's storage system instead of characterStorage
    const savedCharacters = localStorage.getItem('dnd5e_player_characters');

    if (!savedCharacters) {
      alert('Character not found');
      return;
    }

    let character = null; // Declare character variable in outer scope

    try {
      const parsedCharacters = JSON.parse(savedCharacters);

      // Find character in GameContext storage
      const characterEntry = parsedCharacters.find(([id, char]) => id === characterId);

      if (!characterEntry) {
        alert('Character not found');
        return;
      }

      character = characterEntry[1]; // Get character data from [id, character] pair

      if (!character) {
        alert('Character not found');
        return;
      }

      // Add character to GameContext's playerCharacters if not already there
      dispatch({
        type: 'ADD_PLAYER_CHARACTER',
        payload: character
      });

      // Open character Sheet
      dispatch({
        type: 'OPEN_PC_SHEET',
        payload: { characterId, initialTab: 'details' }
      });
    } catch (error) {
      console.error('Error parsing character data:', error);
      alert('Error loading character');
    }
  };

  // Handle toggle folder
  const handleToggleFolder = (folderName) => {
    setCollapsedFolders(prev => ({
      ...prev,
      [folderName]: !prev[folderName]
    }));
  };

  // Handle sort change
  const handleSortChange = (e) => {
    const value = e.target.value;
    const [field, order] = value.split('_');
    setSortBy(field);
    setSortOrder(order);
  };

  // Handle search
  const handleSearchChange = (e) => {
    setFilters(prev => ({
      ...prev,
      search: e.target.value
    }));
  };

  return (
    <div className="character-panel">
      {/* Toolbar */}
      <div className="character-toolbar">
        <button
          className="toolbar-button primary"
          onClick={handleCreateBlank}
          title="Create a blank character"
        >
          <span>+ Blank</span>
        </button>

        <button
          className="toolbar-button primary"
          onClick={handleLaunchCharactermancer}
          title="Launch guided character creator"
        >
          <span>✨ Charactermancer</span>
        </button>

        <button
          className="toolbar-button"
          onClick={handleImport}
          title="Import character from file"
        >
          <span>📥</span>
        </button>

        <select
          className="sort-dropdown"
          value={`${sortBy}_${sortOrder}`}
          onChange={handleSortChange}
          title="Sort characters"
        >
          <option value="name_asc">Name (A-Z)</option>
          <option value="name_desc">Name (Z-A)</option>
          <option value="level_asc">Level (Low-High)</option>
          <option value="level_desc">Level (High-Low)</option>
          <option value="class_asc">Class (A-Z)</option>
          <option value="class_desc">Class (Z-A)</option>
          <option value="race_asc">Race (A-Z)</option>
          <option value="race_desc">Race (Z-A)</option>
          <option value="background_asc">Background (A-Z)</option>
          <option value="background_desc">Background (Z-A)</option>
          <option value="type_asc">Type (PC/NPC)</option>
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
        </select>

        <button
          className={`toolbar-button ${isFilterPanelOpen ? 'active' : ''}`}
          onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
          title="Toggle filters"
        >
          <span>🔍</span>
        </button>
      </div>

      {/* Search */}
      <div className="character-search-section">
        <input
          type="text"
          className="character-search-input"
          placeholder="Search characters..."
          value={filters.search}
          onChange={handleSearchChange}
        />
      </div>

      {/* Filter Panel */}
      {isFilterPanelOpen && (
        <CharacterFilterPanel
          filters={filters}
          setFilters={setFilters}
          characters={characters}
          onClose={() => setIsFilterPanelOpen(false)}
        />
      )}

      {/* Character List */}
      <div
        className="character-list"
        ref={characterListRef}
        tabIndex={0} // Enable keyboard navigation
        aria-label="Character list"
      >
        {loading ? (
          <div className="loading-message">Loading characters...</div>
        ) : processedCharacters.length === 0 ? (
          <div className="empty-message">
            <p>No characters found.</p>
            <p>Create one to get started!</p>
          </div>
        ) : (
          <>
            {/* Render folders */}
            {Object.entries(groupedCharacters).map(([folderName, folderCharacters]) => {
              if (folderCharacters.length === 0) return null;

              const isCollapsed = collapsedFolders[folderName];

              return (
                <div key={folderName} className="character-folder">
                  <div
                    className="folder-header"
                    onClick={() => handleToggleFolder(folderName)}
                  >
                    <span className="folder-icon">{isCollapsed ? '▶' : '▼'}</span>
                    <span className="folder-name">{folderName}</span>
                    <span className="folder-count">{folderCharacters.length}</span>
                  </div>

                  {!isCollapsed && (
                    <div className="folder-contents">
                      {folderCharacters.map(character => (
                        <CharacterListItem
                          key={character.id}
                          character={character}
                          isExpanded={expandedCharacter === character.id}
                          onToggleExpand={() => setExpandedCharacter(
                            expandedCharacter === character.id ? null : character.id
                          )}
                          onViewSheet={handleViewSheet}
                          onExport={handleExport}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
};

export default CharacterPanel;
