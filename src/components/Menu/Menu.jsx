import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext/index';
import { useCharactermancer } from '../Charactermancer/CharactermancerContext';
import { useMusicScanner, flattenMusicTracks } from '../../utils/musicScanner';
import { useSharedMusicPlayer } from '../../hooks/useSharedMusicPlayer';
import { useDragScroll } from '../../hooks/useDragScroll';
import sfxManager from '../../utils/sfxManager';
import DummyTokenConfig from '../DummyToken/DummyTokenConfig';
import { createLevel10Fighter, createSampleFighter } from '../../models/PlayerCharacter';
import { getSaves, saveGame, deleteSave, prepareLoadState } from '../../utils/saveSystem';
import { getAvailableJsonFiles, loadJsonWallData, parseJsonWallData } from '../../utils/jsonWallLoader';
import './Menu.css';

const availableMaps = [
  { name: 'Default Map', value: 'map1_vid' },
  // Gauntlet Arena Maps
  { name: 'Fighting Arena - Day (UHD)', value: 'Fighting_Arena_Day-UHD_gridless', hasWalls: false, hasSound: false },
  { name: 'Fighting Arena - Night (UHD)', value: 'Fighting_Arena_Night-UHD_gridless', hasWalls: true, hasSound: true },
  { name: 'Fighting Arena - Fiery Night (UHD)', value: 'Fighting_Arena_Fiery_Night-UHD_gridless', hasWalls: false, hasSound: false },
  { name: 'Infernal Arena', value: 'Infernal_Arena_gridless_muted', hasWalls: true, hasSound: true },
  // D&D Fantasy Maps
  { name: 'Cascade Pool - Grasslands', value: 'cascade-pool-grasslands', hasWalls: true, hasSound: true },
  { name: 'Dragons Pride', value: 'dragons-pride', hasWalls: true, hasSound: true },
  { name: 'Ruby Sanctum (Holo Dragon)', value: 'ruby-sanctum-holo-dragon', hasWalls: true, hasSound: true },
  { name: 'Ruby Sanctum (No Dragon)', value: 'ruby-sanctum-no-dragon', hasWalls: true, hasSound: true },
  // Raider Camp Maps
  { name: 'Raider Camp - Cave (Empty)', value: 'raider-camp-cave-empty', hasWalls: true, hasSound: true },
  { name: 'Raider Camp - Cave', value: 'raider-camp-cave', hasWalls: true, hasSound: true },
  { name: 'Raider Camp - Ravine', value: 'raider-camp-ravine', hasWalls: true, hasSound: true },
  { name: 'Raider Camp - Ravine (Night)', value: 'raider-camp-ravine-night', hasWalls: true, hasSound: true },
  // Halls of the Spidergod Cult Maps
  { name: 'Halls of Spidergod Cult - Foyer/Shrine/Ritual/Hallway', value: 'halls-spidergod-1-4', hasWalls: true, hasSound: true },
  { name: 'Halls of Spidergod Cult - Jail/Quarters/Tunnel', value: 'halls-spidergod-5-6-10-11', hasWalls: true, hasSound: true },
  { name: 'Halls of Spidergod Cult - Intriguing Chamber', value: 'halls-spidergod-7-8', hasWalls: true, hasSound: true },
  { name: 'Halls of Spidergod Cult - Spider Dragon\'s Cavern', value: 'halls-spidergod-9-12', hasWalls: true, hasSound: true },
  // The Old Witch's Shack Maps
  { name: 'The Old Witch\'s Shack - Areas 1-5, 8', value: 'tows-1-5-8', hasWalls: true, hasSound: true },
  { name: 'The Old Witch\'s Shack - Areas 6-7, 16-18', value: 'tows-6-7-16-18', hasWalls: true, hasSound: true },
  { name: 'The Old Witch\'s Shack - Areas 9-15', value: 'tows-9-15', hasWalls: true, hasSound: true },
  { name: 'The Old Witch\'s Shack - Areas 19-24', value: 'tows-19-24', hasWalls: true, hasSound: true },
  { name: 'The Old Witch\'s Shack - Areas 25-27', value: 'tows-25-27', hasWalls: true, hasSound: true },
  // Other Maps
  { name: 'The Sigil Sanctum - Ruined First Floor', value: 'sigil-sanctum-ruined-first-floor', hasWalls: true, hasSound: true }
];

const Menu = () => {
  const { state, dispatch, updateSettings, startCombat, endCombat, setVisionSystem, setMap, resetHudPositions, toggleMenu, toggleMusicWidget, startDemoMode, endDemoMode, startGauntletMode, endGauntletMode, captureScreenshot } = useGame();
  const charactermancer = useCharactermancer();
  const [view, setView] = useState('main'); // 'main', 'save', 'load'
  const [saveName, setSaveName] = useState('');
  const [saves, setSaves] = useState([]);
  const [loadingSave, setLoadingSave] = useState(false);
  const [availableJsonFiles, setAvailableJsonFiles] = useState([]);
  const [selectedJsonFile, setSelectedJsonFile] = useState('');
  const [loadingJson, setLoadingJson] = useState(false);
  const menuContentRef = useRef(null);
  const saveListRef = useRef(null);

  // Add touch scrolling to menu content
  useDragScroll({
    containerRef: menuContentRef,
    enabled: true,
    direction: 'vertical'
  });

  // Add touch scrolling to save list
  useDragScroll({
    containerRef: saveListRef,
    enabled: true,
    direction: 'vertical'
  });
  
  // We don't use musicPlayerState prop anymore, we use the hook inside components
  // But for legacy controls in menu, we can use the hook directly here if needed.
  const musicPlayer = useSharedMusicPlayer();

  const handleCombatToggle = () => {
    if (state.combatState === 'inactive') {
      const allEntities = [...state.characters, ...state.enemies];

      const turnOrder = allEntities.map(entity => ({
        ...entity,
        initiative: Math.floor(Math.random() * 20) + 1
      })).sort((a, b) => b.initiative - a.initiative);

      startCombat(turnOrder);
    } else {
      endCombat();
    }
    toggleMenu(false);
  };

  useEffect(() => {
    const handleKeyPress = (e) => {
      // Only toggle menu if:
      // 1. M key is pressed
      // 2. Not typing in an input field, textarea, or select
      // 3. Menu is closed OR (menu is open AND not focused on any form element)
      if (e.key === 'm' || e.key === 'M') {
        const isFormElement = e.target.tagName === 'INPUT' ||
                              e.target.tagName === 'TEXTAREA' ||
                              e.target.tagName === 'SELECT';
        
        // If menu is open, only close it (don't toggle settings)
        if (state.menuOpen) {
          if (!isFormElement) {
            toggleMenu(false);
          }
        } else {
          // Menu is closed, only open if not in a form element
          if (!isFormElement) {
            toggleMenu();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [toggleMenu, state.menuOpen]);

  // Load available JSON files on component mount
  useEffect(() => {
    const loadJsonFiles = async () => {
      try {
        const files = await getAvailableJsonFiles();
        setAvailableJsonFiles(files);
      } catch (error) {
        console.error('Failed to load JSON files:', error);
      }
    };
    
    loadJsonFiles();
  }, []);

  const handleLoadCustomJsonWalls = async () => {
    if (!selectedJsonFile) {
      alert('Please select a JSON file first');
      return;
    }

    setLoadingJson(true);
    try {
      const wallData = await loadJsonWallData(selectedJsonFile);
      const parsedData = parseJsonWallData(wallData);
      
      if (parsedData) {
        dispatch({ type: 'LOAD_CUSTOM_JSON_WALLS', payload: parsedData });
        toggleMenu(false);
      } else {
        alert('Failed to load JSON wall data');
      }
    } catch (error) {
      console.error('Error loading custom JSON walls:', error);
      alert('Error loading JSON wall data: ' + error.message);
    } finally {
      setLoadingJson(false);
    }
  };

  const handleSettingChange = (setting, value) => {
    updateSettings({ [setting]: value });
    
    if (setting === 'sfxVolume') {
      sfxManager.setVolume(value);
    } else if (setting === 'diceVolume') {
      sfxManager.setDiceVolume(value);
    } else if (setting === 'diceSoundEnabled') {
      sfxManager.setEnabled(value);
    }
  };

  const handleSaveGame = async () => {
    setLoadingSave(true);
    try {
      // Capture screenshot first
      const screenshot = await captureScreenshot();
      saveGame(saveName || undefined, state, screenshot);
      setView('main');
      alert('Game Saved Successfully!');
    } catch (e) {
      console.error(e);
      alert('Failed to save game');
    } finally {
      setLoadingSave(false);
    }
  };

  const handleLoadGame = (save) => {
    if (window.confirm(`Load "${save.metadata.name}"? Unsaved progress will be lost.`)) {
      try {
        const hydratedState = prepareLoadState(save);
        dispatch({ type: 'LOAD_SAVED_GAME', payload: hydratedState });
        toggleMenu(false);
      } catch (e) {
        console.error(e);
        alert('Failed to load save file.');
      }
    }
  };

  const handleDeleteSave = (id) => {
    if (window.confirm('Are you sure you want to delete this save?')) {
      deleteSave(id);
      setSaves(getSaves()); // Refresh list
    }
  };

  const handleQuitDemo = () => {
    if (window.confirm('Do you want to save your progress before quitting the Demo?')) {
      setView('save');
    } else {
       endDemoMode();
       toggleMenu(false);
    }
  };

  const handleQuitGauntlet = () => {
    if (window.confirm('Are you sure you want to quit the Gauntlet? All progress will be lost.')) {
       endGauntletMode();
       toggleMenu(false);
    }
  };

  if (!state.menuOpen) {
    return null;
  }

  const renderMainView = () => (
      <>
          <div className="menu-section">
            <h3>Game Management</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button className="action-button" onClick={() => {
                    setSaves(getSaves());
                    setView('save');
                    setSaveName(`Save ${new Date().toLocaleTimeString()}`);
                }}>Save Game</button>
                <button className="action-button" onClick={() => {
                    setSaves(getSaves());
                    setView('load');
                }}>Load Game</button>
                {state.demoModeActive && (
                    <button className="action-button" style={{ backgroundColor: '#4a0e0e', borderColor: '#ff4444' }} onClick={handleQuitDemo}>
                        Quit Demo Mode
                    </button>
                )}
                {state.gauntletModeActive && (
                    <button className="action-button" style={{ backgroundColor: '#4a0e0e', borderColor: '#ff4444' }} onClick={handleQuitGauntlet}>
                        Quit Gauntlet Mode
                    </button>
                )}
                {window.gauntletTutorialActive && (
                    <button 
                        className="action-button" 
                        style={{ backgroundColor: '#2a0e4e', borderColor: '#9932cc' }} 
                        onClick={() => {
                            if (window.gauntletTutorialSkipHandler) {
                                window.gauntletTutorialSkipHandler();
                                toggleMenu(false);
                            }
                        }}
                    >
                        ⏭️ Skip Tutorial Fight
                    </button>
                )}
            </div>
          </div>

          <div className="menu-section">
            <h3>Audio</h3>
            <label>
              Music Volume: {state.settings.musicVolume.toFixed(2)}
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.settings.musicVolume}
                onChange={(e) => handleSettingChange('musicVolume', parseFloat(e.target.value))}
              />
            </label>
            <label>
              SFX Volume: {state.settings.sfxVolume.toFixed(2)}
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.settings.sfxVolume}
                onChange={(e) => handleSettingChange('sfxVolume', parseFloat(e.target.value))}
              />
            </label>
            <label>
              Dice Volume: {state.settings.diceVolume.toFixed(2)}
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.settings.diceVolume}
                onChange={(e) => handleSettingChange('diceVolume', parseFloat(e.target.value))}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.diceSoundEnabled}
                onChange={(e) => handleSettingChange('diceSoundEnabled', e.target.checked)}
              />
              Enable Dice Sound
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.use3DDice}
                onChange={(e) => handleSettingChange('use3DDice', e.target.checked)}
              />
              Use 3D Dice Physics
            </label>
            {state.settings.use3DDice && (
              <>
                <label>
                  Dice Scale: {state.settings.diceScale}
                  <input
                    type="range"
                    min="1"
                    max="30"
                    step="0.5"
                    value={state.settings.diceScale}
                    onChange={(e) => handleSettingChange('diceScale', parseFloat(e.target.value))}
                  />
                </label>
                <label>
                  Dice Tray Size: {state.settings.diceTraySize}px
                  <input
                    type="range"
                    min="200"
                    max="800"
                    step="50"
                    value={state.settings.diceTraySize}
                    onChange={(e) => handleSettingChange('diceTraySize', parseInt(e.target.value))}
                  />
                </label>
              </>
            )}
            <label>
              <input
                type="checkbox"
                checked={state.showMusicWidget}
                onChange={toggleMusicWidget}
              />
              Show Music Widget
            </label>
          </div>

          <div className="menu-section">
            <h3>Music Player</h3>
            <MusicPlayerInMenu />
          </div>

          <div className="menu-section">
            <h3>Display</h3>
            <label>
              Grid Transparency: {(state.settings.gridTransparency * 100).toFixed(0)}%
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.settings.gridTransparency}
                onChange={(e) => handleSettingChange('gridTransparency', parseFloat(e.target.value))}
              />
            </label>
            <label>
              Grid Color:
              <input
                type="color"
                value={state.settings.gridColor || '#000000'}
                onChange={(e) => handleSettingChange('gridColor', e.target.value)}
                style={{ marginLeft: '10px', width: '50px', height: '30px' }}
              />
            </label>
            <label>
              Anime4K Upscaling:
              <select
                value={state.settings.anime4KMode || ''}
                onChange={(e) => handleSettingChange('anime4KMode', e.target.value || null)}
              >
                <option value="">Disabled</option>
                <option value="A">Mode A (Fast)</option>
                <option value="B">Mode B (Fast)</option>
                <option value="C">Mode C (Fast)</option>
                <option value="AA">Mode A+A (Fast)</option>
                <option value="BB">Mode B+B (Fast)</option>
                <option value="CA">Mode C+A (Fast)</option>
              </select>
            </label>
            <label>
              Physical Grid Scaling:
              <select
                value={state.settings.physicalGridSize || ''}
                onChange={(e) => handleSettingChange('physicalGridSize', e.target.value || null)}
              >
                <option value="">Fill Screen (Auto-scale)</option>
                <option value="freegrid">Free Grid</option>
                <option value="manual">Manual</option>
                <option value="24">24" Screen (~1.2" grid)</option>
                <option value="27">27" Screen (~1.0" grid) ★ Recommended</option>
                <option value="32">32" Screen (~0.9" grid)</option>
                <option value="43">43" Screen (~0.7" grid)</option>
                <option value="48">48" Screen (~0.6" grid)</option>
                <option value="50">50" Screen (~0.6" grid)</option>
                <option value="55">55" Screen (~0.5" grid)</option>
                <option value="60">60" Screen (~0.5" grid)</option>
                <option value="65">65" Screen (~0.5" grid)</option>
              </select>
            </label>
            {!state.settings.physicalGridSize && (
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Grid automatically scales to fill entire screen
              </div>
            )}
            {state.settings.physicalGridSize === 'freegrid' && (
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Grid size independent of map walls - walls stay at original positions
              </div>
            )}
            {state.settings.physicalGridSize && state.settings.physicalGridSize !== 'manual' && state.settings.physicalGridSize !== 'freegrid' && (
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Grid will scale to ~1" physical size for {state.settings.physicalGridSize}" screen
              </div>
            )}
            {(state.settings.physicalGridSize === 'manual' || state.settings.physicalGridSize === 'freegrid') && (
              <label>
                {state.settings.physicalGridSize === 'freegrid' ? 'Free ' : 'Manual '}Grid Size: {state.gridSize || 60}px
                <input
                  type="range"
                  min="20"
                  max="200"
                  step="1"
                  value={state.gridSize || 60}
                  onChange={(e) => dispatch({ type: 'UPDATE_SETTINGS', payload: { gridSize: parseInt(e.target.value) } })}
                />
                <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '0.9em', color: '#aaa' }}>Preview:</span>
                  <div style={{
                    width: `${state.gridSize || 60}px`,
                    height: `${state.gridSize || 60}px`,
                    border: `2px solid ${state.settings.gridColor || '#000000'}`,
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                  }} />
                  <span style={{ fontSize: '0.9em', color: '#aaa' }}>{state.gridSize || 60}×{state.gridSize || 60}px</span>
                </div>
              </label>
            )}

            {state.settings.physicalGridSize === 'manual' && (
              <>
                <label>
                  Grid Columns (X): {state.gridConfiguration.gridColumns}
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="1"
                    value={state.gridConfiguration.gridColumns}
                    onChange={(e) => dispatch({ type: 'UPDATE_GRID_CONFIGURATION', payload: { gridColumns: parseInt(e.target.value) } })}
                  />
                </label>
                <label>
                  Grid Rows (Y): {state.gridConfiguration.gridRows}
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="1"
                    value={state.gridConfiguration.gridRows}
                    onChange={(e) => dispatch({ type: 'UPDATE_GRID_CONFIGURATION', payload: { gridRows: parseInt(e.target.value) } })}
                  />
                </label>
              </>
            )}
            <label>
              HUD Transparency: {(state.settings.hudTransparency * 100).toFixed(0)}%
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={state.settings.hudTransparency}
                onChange={(e) => handleSettingChange('hudTransparency', parseFloat(e.target.value))}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.fogOfWarEnabled}
                onChange={(e) => handleSettingChange('fogOfWarEnabled', e.target.checked)}
              />
              Enable Fog of War
            </label>
            {state.settings.fogOfWarEnabled && (
              <>
                <label>
                  Vision System:
                  <select
                    value={state.settings.visionSystem || state.visionSystem}
                    onChange={(e) => setVisionSystem(e.target.value)}
                  >
                    <option value="shadowcast">Shadowcasting</option>
                    <option value="polygon">Polygon (Foundry-style)</option>
                    <option value="realtime_vision">Real-Time Vision (Smooth)</option>
                  </select>
                </label>
                <label>
                  Vision Update Mode:
                  <select
                    value={state.settings.visionUpdateMode}
                    onChange={(e) => handleSettingChange('visionUpdateMode', e.target.value)}
                  >
                    <option value="on_drop">On Drop (Update when token released)</option>
                    <option value="per_square">Per Square (Update each square entered)</option>
                    <option value="realtime">Realtime (Seamless continuous update)</option>
                  </select>
                </label>
                <label>
                  Fog Exploration Memory:
                  <select
                    value={state.settings.fogExplorationMode}
                    onChange={(e) => handleSettingChange('fogExplorationMode', e.target.value)}
                  >
                    <option value="reset">Reset to Dark (No memory)</option>
                    <option value="visible">Stay Visible (Permanent reveal)</option>
                    <option value="dim">Dimmed (Seen but not in view)</option>
                  </select>
                </label>
                
                {state.settings.fogExplorationMode === 'dim' && (
                  <label>
                    Dimmed Fog Opacity: {state.settings.fogDimmedOpacity || 70}%
                    <input
                      type="range"
                      min="10"
                      max="100"
                      step="5"
                      value={state.settings.fogDimmedOpacity || 70}
                      onChange={(e) => handleSettingChange('fogDimmedOpacity', parseInt(e.target.value))}
                    />
                  </label>
                )}
              </>
            )}
            <label>
              <input
                type="checkbox"
                checked={state.settings.showFPS}
                onChange={(e) => handleSettingChange('showFPS', e.target.checked)}
              />
              Show FPS Counter
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.showPlayerHUDs !== false}
                onChange={(e) => handleSettingChange('showPlayerHUDs', e.target.checked)}
              />
              Show Player HUDs
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.showMapWalls}
                onChange={(e) => handleSettingChange('showMapWalls', e.target.checked)}
              />
              Display Map Walls
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.showLegalMoves}
                onChange={(e) => handleSettingChange('showLegalMoves', e.target.checked)}
              />
              Show Legal Moves (Green Tint)
            </label>
            <label>
              HUD Scale: {(state.settings.hudScale * 100).toFixed(0)}%
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={state.settings.hudScale}
                onChange={(e) => handleSettingChange('hudScale', parseFloat(e.target.value))}
              />
            </label>
            <label>
              UI Scale: {(state.settings.uiScale * 100).toFixed(0)}%
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={state.settings.uiScale}
                onChange={(e) => handleSettingChange('uiScale', parseFloat(e.target.value))}
              />
            </label>
            <label>
              Door Icon Scale: {(state.settings.doorIconScale * 100).toFixed(0)}%
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={state.settings.doorIconScale}
                onChange={(e) => handleSettingChange('doorIconScale', parseFloat(e.target.value))}
              />
            </label>
            <label>
              Initiative Bar Orientation:
              <select
                value={state.settings.initiativeBarOrientation}
                onChange={(e) => handleSettingChange('initiativeBarOrientation', e.target.value)}
              >
                <option value="fixed">Keep in Same Position</option>
                <option value="flip_with_screen">Flip with Screen</option>
                <option value="flip_with_turn">Flip with Player Turn</option>
              </select>
            </label>
            <label>
              Initiative Bar Position:
              <select
                value={state.settings.initiativeTrackerPosition || 'right-center'}
                onChange={(e) => handleSettingChange('initiativeTrackerPosition', e.target.value)}
              >
                <option value="hidden">Hidden</option>
                <option value="left-top">Left Top</option>
                <option value="left-center">Left Center</option>
                <option value="left-bottom">Left Bottom</option>
                <option value="right-top">Right Top</option>
                <option value="right-center">Right Center</option>
                <option value="right-bottom">Right Bottom</option>
                <option value="top-center">Top Center</option>
                <option value="bottom-center">Bottom Center</option>
              </select>
            </label>
            <button
              className="action-button"
              onClick={resetHudPositions}
              title="Reset all HUDs to their default positions"
            >
              Reset HUD Positions
            </button>
          </div>

          <div className="menu-section">
            <h3>Token Display</h3>
            <label>
              Enemy Token Rings:
              <select
                value={state.settings.enemyRingDisplay || 'red'}
                onChange={(e) => handleSettingChange('enemyRingDisplay', e.target.value)}
              >
                <option value="red">Red Ring Around Enemy Tokens</option>
                <option value="colored">Different Colored Rings Around Enemy Tokens</option>
                <option value="none">No Ring Around Enemy Tokens</option>
              </select>
            </label>
            <label>
              Player Character Rings:
              <select
                value={state.settings.playerRingDisplay || 'colored'}
                onChange={(e) => handleSettingChange('playerRingDisplay', e.target.value)}
              >
                <option value="colored">Colored Ring Around Player Character Tokens</option>
                <option value="none">No Ring Around Player Character Tokens</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.linkVision !== false}
                onChange={(e) => handleSettingChange('linkVision', e.target.checked)}
              />
              Link Vision Between All Tokens
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ When checked, all character tokens and dummy tokens share vision even when not selected
              </div>
            </label>
          </div>

          <div className="menu-section">
            <h3>Map Tools</h3>
            <button
              className="action-button"
              onClick={() => {
                dispatch({ type: 'ENTER_WALL_DRAWING_MODE' });
                toggleMenu(false);
              }}
              style={{
                background: 'linear-gradient(to right, #2c3e50, #3498db)',
                border: '1px solid #3498db',
                marginBottom: '10px'
              }}
            >
              🖊️ Draw Walls
            </button>
          </div>

          <div className="menu-section">
            <h3>Gameplay</h3>
            <label>
              Hit Effect:
              <select
                value={state.settings.hitEffect}
                onChange={(e) => handleSettingChange('hitEffect', e.target.value)}
              >
                <option value="none">None</option>
                <option value="shake">Token Shake</option>
                <option value="flash">Token Flash</option>
                <option value="blood">Blood Splatter</option>
                <option value="pushback">Token Pushback</option>
              </select>
            </label>
            <label>
              Movement Mode:
              <select
                value={state.settings.movementMode}
                onChange={(e) => handleSettingChange('movementMode', e.target.value)}
              >
                <option value="drag">Drag</option>
                <option value="click">Click</option>
                <option value="click_drag">Click & Drag</option>
              </select>
            </label>
            <label>
              Movement Confirmation:
              <select
                value={state.settings.moveConfirmationMode}
                onChange={(e) => handleSettingChange('moveConfirmationMode', e.target.value)}
              >
                <option value="auto">Auto (3 seconds)</option>
                <option value="manual">Manual (Button)</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.dragRulerEnabled}
                onChange={(e) => handleSettingChange('dragRulerEnabled', e.target.checked)}
              />
              Enable Drag Ruler
            </label>
            {state.settings.dragRulerEnabled && (
              <>
                <label>
                  Ruler Style:
                  <select
                    value={state.settings.dragRulerStyle}
                    onChange={(e) => handleSettingChange('dragRulerStyle', e.target.value)}
                  >
                    <option value="line">Straight Line</option>
                    <option value="tint">Tint Squares</option>
                  </select>
                </label>
                <label>
                  Distance Display:
                  <select
                    value={state.settings.dragRulerDistanceDisplay}
                    onChange={(e) => handleSettingChange('dragRulerDistanceDisplay', e.target.value)}
                  >
                    <option value="original">Original Position</option>
                    <option value="new">New Position</option>
                    <option value="both">Both Positions</option>
                    <option value="middle">Middle of Path</option>
                  </select>
                </label>
                <label>
                  Distance Unit:
                  <select
                    value={state.settings.dragRulerUnit}
                    onChange={(e) => handleSettingChange('dragRulerUnit', e.target.value)}
                  >
                    <option value="feet">Feet (5ft per square)</option>
                    <option value="squares">Squares</option>
                  </select>
                </label>
              </>
            )}
            <label>
              Map:
              <select
                value={state.selectedMap}
                onChange={async (e) => {
                  const selectedValue = e.target.value;
                  
                  // Check if it's a custom JSON map
                  if (selectedValue.startsWith('custom:')) {
                    const filename = selectedValue.replace('custom:', '');
                    
                    // Load the custom JSON walls
                    try {
                      const wallData = await loadJsonWallData(filename);
                      const parsedData = parseJsonWallData(wallData);
                      
                      if (parsedData) {
                        dispatch({ type: 'LOAD_CUSTOM_JSON_WALLS', payload: parsedData });
                      }
                    } catch (error) {
                      console.error('Error loading custom JSON map:', error);
                      alert('Error loading custom map: ' + error.message);
                    }
                  } else {
                    // Regular map selection
                    setMap(selectedValue);
                  }
                }}
              >
                {availableMaps.map(map => (
                  <option key={map.value} value={map.value}>
                    {map.name}
                  </option>
                ))}
                {availableJsonFiles.length > 0 && (
                  <optgroup label="─── Custom Maps ───">
                    {availableJsonFiles.map(file => (
                      <option key={`custom-${file.filename}`} value={`custom:${file.filename}`}>
                        📄 {file.displayName}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            
            <label>
              Custom JSON Wall Data:
              <select
                value={selectedJsonFile}
                onChange={(e) => setSelectedJsonFile(e.target.value)}
                disabled={loadingJson}
              >
                <option value="">Select JSON file...</option>
                {availableJsonFiles.map(file => (
                  <option key={file.filename} value={file.filename}>
                    {file.displayName}
                  </option>
                ))}
              </select>
              <button
                className="action-button"
                onClick={handleLoadCustomJsonWalls}
                disabled={!selectedJsonFile || loadingJson}
                style={{ marginLeft: '10px' }}
              >
                {loadingJson ? 'Loading...' : 'Load JSON Walls'}
              </button>
            </label>
          </div>

          <div className="menu-section">
            <h3>Input & Multitouch</h3>
            <label>
              <input
                type="checkbox"
                checked={state.settings.enableTouchKeyboard !== false}
                onChange={(e) => handleSettingChange('enableTouchKeyboard', e.target.checked)}
              />
              Enable Touch Keyboard for Text Input
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Shows on-screen keyboard for touch devices (Gauntlet mode compatible)
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.enableTouchGestures !== false}
                onChange={(e) => handleSettingChange('enableTouchGestures', e.target.checked)}
              />
              Enable Advanced Touch Gestures
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Multi-touch controls for enhanced gameplay (pinch-zoom, drag-scroll)
              </div>
            </label>
            <label>
              Touch Sensitivity: {(state.settings.touchSensitivity || 1.0).toFixed(1)}x
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={state.settings.touchSensitivity || 1.0}
                onChange={(e) => handleSettingChange('touchSensitivity', parseFloat(e.target.value))}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.touchFeedbackEnabled !== false}
                onChange={(e) => handleSettingChange('touchFeedbackEnabled', e.target.checked)}
              />
              Enable Touch Feedback Animations
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.hapticFeedbackEnabled !== false}
                onChange={(e) => handleSettingChange('hapticFeedbackEnabled', e.target.checked)}
              />
              Enable Haptic Feedback (Vibration)
            </label>
            <label>
              Haptic Intensity: {(state.settings.hapticIntensity || 0.7).toFixed(1)}
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.1"
                value={state.settings.hapticIntensity || 0.7}
                onChange={(e) => handleSettingChange('hapticIntensity', parseFloat(e.target.value))}
              />
            </label>
            <div style={{ marginTop: '10px', padding: '10px', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '4px' }}>
              <div style={{ fontSize: '0.9em', color: '#ccc', marginBottom: '5px' }}>
                <strong>Touch Features Active:</strong>
              </div>
              <div style={{ fontSize: '0.8em', color: '#aaa', lineHeight: '1.4' }}>
                ✅ TouchKeyboard (Gauntlet mode)<br/>
                ✅ Drag-scroll with momentum<br/>
                ✅ Pinch-to-zoom on game board<br/>
                ✅ Multi-touch character selection<br/>
                ✅ Touch token movement<br/>
                {state.settings.enableTouchKeyboard !== false && '✅ Touch keyboard for text input'}
              </div>
            </div>
          </div>

          <div className="menu-section">
            <h3>Gesture Customization</h3>
            <label>
              <input
                type="checkbox"
                checked={state.settings.gestureDoubleTapEnabled !== false}
                onChange={(e) => handleSettingChange('gestureDoubleTapEnabled', e.target.checked)}
              />
              Enable Double-Tap Gestures
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Double-tap to zoom, open menus, etc.
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.gestureLongPressEnabled !== false}
                onChange={(e) => handleSettingChange('gestureLongPressEnabled', e.target.checked)}
              />
              Enable Long-Press Gestures
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Long-press for drag operations and context menus
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.gestureSwipeEnabled !== false}
                onChange={(e) => handleSettingChange('gestureSwipeEnabled', e.target.checked)}
              />
              Enable Swipe Gestures
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Swipe to navigate between tabs and panels
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.gesturePinchEnabled !== false}
                onChange={(e) => handleSettingChange('gesturePinchEnabled', e.target.checked)}
              />
              Enable Pinch Gestures
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Pinch-to-zoom on game board and maps
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.gestureRotateEnabled !== false}
                onChange={(e) => handleSettingChange('gestureRotateEnabled', e.target.checked)}
              />
              Enable Rotate Gestures (Experimental)
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Two-finger rotation for map orientation
              </div>
            </label>
          </div>

          <div className="menu-section">
            <h3>Touch Performance Optimization</h3>
            <label>
              Performance Mode:
              <select
                value={state.settings.touchPerformanceMode || 'balanced'}
                onChange={(e) => handleSettingChange('touchPerformanceMode', e.target.value)}
              >
                <option value="performance">Performance (60fps priority)</option>
                <option value="balanced">Balanced (recommended)</option>
                <option value="quality">Quality (smoothest animations)</option>
              </select>
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Adjusts touch processing for different device capabilities
              </div>
            </label>
            <label>
              Touch Debounce Delay: {state.settings.touchDebounceDelay || 16}ms
              <input
                type="range"
                min="8"
                max="32"
                step="4"
                value={state.settings.touchDebounceDelay || 16}
                onChange={(e) => handleSettingChange('touchDebounceDelay', parseInt(e.target.value))}
              />
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Lower = more responsive, higher = better performance
              </div>
            </label>
            <label>
              Touch Throttle Rate: {state.settings.touchThrottleRate || 60} events/sec
              <input
                type="range"
                min="30"
                max="120"
                step="10"
                value={state.settings.touchThrottleRate || 60}
                onChange={(e) => handleSettingChange('touchThrottleRate', parseInt(e.target.value))}
              />
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Maximum touch events processed per second
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.enableTouchPrediction !== false}
                onChange={(e) => handleSettingChange('enableTouchPrediction', e.target.checked)}
              />
              Enable Touch Prediction
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Predicts touch end positions for smoother movement
              </div>
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.settings.enableTouchSmoothing !== false}
                onChange={(e) => handleSettingChange('enableTouchSmoothing', e.target.checked)}
              />
              Enable Touch Smoothing
              <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
                ℹ️ Smooths touch input for better precision
              </div>
            </label>
          </div>

          <div className="menu-section">
            <DummyTokenConfig />
          </div>

          <div className="menu-section">
            <h3>Combat</h3>
            <button
              className="action-button"
              onClick={handleCombatToggle}
            >
              {state.combatState === 'inactive' ? 'Start Combat' : 'End Combat'}
            </button>
          </div>

          <div className="menu-section">
            <h3>Player Characters</h3>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
              <button
                className="action-button"
                onClick={() => {
                  const fighter = createLevel10Fighter();
                  fighter.hudCorner = 'top-left';

                  dispatch({ type: 'ADD_PLAYER_CHARACTER', payload: fighter });

                  // Spawn token on map
                  const token = {
                    ...fighter,
                    gridX: 5,
                    gridY: 5,
                    isPlayer: true,
                    hp: fighter.hitPoints.current,
                    maxHp: fighter.hitPoints.max
                  };
                  dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });

                  // Force enable HUDs
                  updateSettings({ showPlayerHUDs: true });

                  toggleMenu(false);
                }}
              >
                Spawn Test Fighter (Top-Left)
              </button>
              <button
                className="action-button"
                onClick={() => {
                  const cleric = createSampleFighter();
                  cleric.name = 'Brother Alaric';
                  cleric.characterClass = 'Cleric';
                  cleric.id = `char-cleric-${Date.now()}`;
                  cleric.hudCorner = 'top-right';

                  dispatch({ type: 'ADD_PLAYER_CHARACTER', payload: cleric });

                  // Spawn token on map
                  const token = {
                    ...cleric,
                    gridX: 8,
                    gridY: 5,
                    isPlayer: true,
                    hp: cleric.hitPoints.current,
                    maxHp: cleric.hitPoints.max
                  };
                  dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });

                  // Force enable HUDs
                  updateSettings({ showPlayerHUDs: true });

                  toggleMenu(false);
                }}
              >
                Spawn Test Cleric (Top-Right)
              </button>
            </div>
            <button
              className="action-button"
              onClick={() => {
                // Get the first PC from playerCharacters map
                const firstPC = Array.from(state.playerCharacters.values())[0];
                if (firstPC) {
                  dispatch({
                    type: 'OPEN_PC_SHEET',
                    payload: { characterId: firstPC.id }
                  });
                  toggleMenu(false);
                }
              }}
            >
              Open PC Sheet (Test)
            </button>
            <button
              className="action-button"
              onClick={() => {
                charactermancer.actions.startCharactermancer();
                toggleMenu(false);
              }}
            >
              Create Character
            </button>
          </div>

          <div className="menu-section">
             <h3>Game Modes</h3>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
               <button
                  className="action-button demo-adventure-btn"
                  onClick={() => {
                     toggleMenu(false);
                     startDemoMode();
                  }}
                  style={{
                    background: 'linear-gradient(to right, #4a0e0e, #8a2be2)',
                    border: '1px solid gold',
                    padding: '1rem',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    boxShadow: '0 0 10px rgba(138, 43, 226, 0.5)'
                  }}
               >
                 Demo Adventure (4 players)
               </button>

               <button
                  className="action-button gauntlet-mode-btn"
                  onClick={() => {
                     toggleMenu(false);
                     startGauntletMode();
                  }}
                  style={{
                    background: 'linear-gradient(to right, #1a1a2e, #4a0e4e)',
                    border: '1px solid #9932cc',
                    padding: '1rem',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    boxShadow: '0 0 10px rgba(153, 50, 204, 0.5)',
                    color: '#e0e0e0'
                  }}
               >
                 ⚔️ Drow Gauntlet Mode
               </button>
             </div>
          </div>
      </>
  );

  const renderSaveView = () => (
      <div className="menu-section">
          <h3>Save Game</h3>
          <div style={{ marginBottom: '15px' }}>
              <label>Save Name:</label>
              <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  style={{ width: '100%', padding: '8px', marginTop: '5px', background: '#333', color: 'white', border: '1px solid #555' }}
              />
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="action-button" onClick={handleSaveGame} disabled={loadingSave}>
                {loadingSave ? 'Saving...' : 'Save'}
            </button>
            <button className="action-button" onClick={() => setView('main')}>Cancel</button>
          </div>

          {state.demoModeActive && (
             <div style={{ marginTop: '20px', borderTop: '1px solid #444', paddingTop: '10px' }}>
                <button className="action-button" style={{ backgroundColor: '#4a0e0e' }} onClick={() => {
                    endDemoMode();
                    toggleMenu(false);
                }}>
                    Quit Without Saving
                </button>
             </div>
          )}
          {state.gauntletModeActive && (
             <div style={{ marginTop: '20px', borderTop: '1px solid #444', paddingTop: '10px' }}>
                <button className="action-button" style={{ backgroundColor: '#4a0e0e' }} onClick={() => {
                    endGauntletMode();
                    toggleMenu(false);
                }}>
                    Quit Without Saving
                </button>
             </div>
          )}
      </div>
  );

  const renderLoadView = () => (
      <div className="menu-section">
          <h3>Load Game</h3>
          <div ref={saveListRef} className="save-list" style={{ maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {saves.length === 0 && <p style={{ color: '#aaa', fontStyle: 'italic' }}>No saved games found.</p>}
              {saves.map(save => (
                  <div key={save.metadata.id} className="save-slot" style={{ background: 'rgba(0,0,0,0.3)', padding: '10px', borderRadius: '4px', border: '1px solid #444' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                          <strong style={{ color: 'gold' }}>{save.metadata.name}</strong>
                          <span style={{ fontSize: '0.8em', color: '#aaa' }}>{save.metadata.dateString}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                          {save.metadata.screenshot && (
                              <img src={save.metadata.screenshot} alt="Map Preview" style={{ width: '120px', height: '68px', objectFit: 'cover', borderRadius: '2px', border: '1px solid #555' }} />
                          )}
                          <div style={{ flex: 1, fontSize: '0.9em', color: '#ccc' }}>
                              <div>Map: {save.metadata.mapName}</div>
                              <div>Characters: {save.metadata.characterCount}</div>
                          </div>
                      </div>
                      <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
                          <button className="action-button" style={{ padding: '5px 10px', fontSize: '0.9em' }} onClick={() => handleLoadGame(save)}>Load</button>
                          <button className="action-button" style={{ padding: '5px 10px', fontSize: '0.9em', backgroundColor: '#4a0e0e' }} onClick={() => handleDeleteSave(save.metadata.id)}>Delete</button>
                      </div>
                  </div>
              ))}
          </div>
          <button className="action-button" style={{ marginTop: '15px' }} onClick={() => setView('main')}>Back</button>
      </div>
  );

  return (
    <div className="menu-overlay">
      <div
        className="menu-panel"
        style={{
          transform: `rotate(${state.menuOrientation}deg)`,
          transformOrigin: 'center'
        }}
      >
        <div className="menu-header">
          <h2 className="dnd-fantasy-header">FrameQuest Menu</h2>
          <button className="close-button" onClick={() => toggleMenu(false)}>×</button>
        </div>

        <div ref={menuContentRef} className="menu-content">
            {view === 'main' && renderMainView()}
            {view === 'save' && renderSaveView()}
            {view === 'load' && renderLoadView()}
        </div>
      </div>
    </div>
  );
};

// Music Player Component for Menu
const MusicPlayerInMenu = () => {
  const {
    currentTrackIndex,
    shuffledTracks,
    isPlaying,
    currentFolder,
    loading,
    error,
    folders,
    togglePlayPause,
    skipTrack,
    previousTrack,
    setCurrentFolder
  } = useSharedMusicPlayer();

  if (loading) {
    return <div>Loading music...</div>;
  }

  if (error) {
    return <div>Error loading music: {error.message}</div>;
  }

  return (
    <div className="menu-music-player">
      <div className="folder-selector">
        <select
          value={currentFolder}
          onChange={(e) => setCurrentFolder(e.target.value)}
          className="folder-dropdown"
        >
          {folders.map(folder => (
            <option key={folder} value={folder}>{folder}</option>
          ))}
        </select>
      </div>
      <div className="music-controls">
        <button onClick={previousTrack} title="Previous Track">⏮</button>
        <button onClick={togglePlayPause} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? '⏸' : '▶'}
        </button>
        <button onClick={skipTrack} title="Next Track">⏭</button>
      </div>
      <div className="track-info">
        {shuffledTracks.length > 0 ? (
          `Track ${currentTrackIndex + 1} of ${shuffledTracks.length} (${currentFolder} folder)`
        ) : (
          'No tracks found'
        )}
      </div>
    </div>
  );
};

export default Menu;
