import React, { useState, useEffect } from 'react';
import DummyTokenConfig from '../DummyToken/DummyTokenConfig';
import { createLevel10Fighter, createSampleFighter } from '../../models/PlayerCharacter';
import { loadJsonWallData, parseJsonWallData } from '../../utils/jsonWallLoader';
import NetworkMenu from './NetworkMenu';
import { useSharedMusicPlayer } from '../../hooks/useSharedMusicPlayer';
import { getSaves } from '../../utils/saveSystem';

// Music Player Component for Menu Tab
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

const MenuTabContent = ({
  tabId,
  state,
  handleSettingChange,
  handleCombatToggle,
  toggleMusicWidget,
  resetHudPositions,
  setView,
  handleSaveGame,
  handleLoadGame,
  handleQuitDemo,
  handleQuitGauntlet,
  handleLoadCustomJsonWalls,
  availableMaps,
  availableJsonFiles,
  selectedJsonFile,
  setSelectedJsonFile,
  loadingJson,
  saveName,
  setSaveName,
  saves,
  loadingSave,
  handleDeleteSave,
  enterVirtualTabletop,
  startGauntletMode,
  startAdventureMode,
  gauntletContext,
  charactermancer,
  dispatch,
  toggleMenu,
  updateSettings,
  updateGridConfiguration,
  setMap,
  captureScreenshot,
  endDemoMode,
  endGauntletMode,
  endAdventureMode,
  handleQuitAdventure,
  setVisionSystem,
  setShowImportDialog
}) => {
  const [displays, setDisplays] = useState([]);
  const [selectedDisplayId, setSelectedDisplayId] = useState('');
  const [launchFullscreen, setLaunchFullscreen] = useState(true);

  useEffect(() => {
    if (window.electronAPI?.getDisplays) {
      window.electronAPI.getDisplays().then(d => {
        setDisplays(d);
        const external = d.find(display => !display.isPrimary);
        if (external) setSelectedDisplayId(external.id);
        else if (d.length > 0) setSelectedDisplayId(d[0].id);
      }).catch(err => console.error('Error fetching displays:', err));
    }
  }, []);

  const handleLaunchPlayerWindow = async () => {
    if (window.electronAPI?.launchPlayerWindow) {
      await window.electronAPI.launchPlayerWindow({
        displayId: parseInt(selectedDisplayId),
        fullscreen: launchFullscreen
      });
      toggleMenu(false);
    }
  };

  const renderGameManagement = () => (
    <>
      <div className="menu-section">
        <h3>Game State</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button className="action-button" onClick={() => {
            // Get saves and set view to save
            const savesList = getSaves();
            setView('save');
            setSaveName(`Save ${new Date().toLocaleTimeString()}`);
          }}>Save Game</button>
          <button className="action-button" onClick={() => {
            // Get saves and set view to load
            const savesList = getSaves();
            setView('load');
          }}>Load Game</button>
          <button className="action-button" onClick={() => setView('network')} style={{ background: 'linear-gradient(to right, #1a1a2e, #16213e)', border: '1px solid #0f3460' }}>
            🌐 Network Access
          </button>
        </div>
      </div>

      <div className="menu-section">
        <h3>Second Screen Player View</h3>
        <label>
          Select Display:
          <select
            value={selectedDisplayId}
            onChange={e => setSelectedDisplayId(e.target.value)}
            style={{ width: '100%', marginBottom: '10px' }}
          >
            {displays.map((d, index) => (
              <option key={d.id} value={d.id}>
                Display {index + 1} ({d.bounds.width}x{d.bounds.height}) {d.isPrimary ? '[Primary]' : ''}
              </option>
            ))}
            {displays.length === 0 && <option value="">No displays found</option>}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={launchFullscreen}
            onChange={e => setLaunchFullscreen(e.target.checked)}
          />
          Launch in Fullscreen
        </label>
        <button
          className="action-button"
          onClick={handleLaunchPlayerWindow}
          style={{
            background: 'linear-gradient(to right, #005c97, #363795)',
            border: '1px solid #4a90e2',
            marginTop: '10px'
          }}
        >
          🖥️ Launch Player Window
        </button>
      </div>

      <div className="menu-section">
        <h3>Game Modes</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            className="action-button"
            onClick={() => {
              toggleMenu(false);
              enterVirtualTabletop();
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
            ⚔️ Virtual Tabletop Mode
          </button>

          <button
            className="action-button gauntlet-mode-btn"
            onClick={() => {
              toggleMenu(false);
              startGauntletMode();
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
            🏰 Gauntlet Mode
          </button>

          <button
            className="action-button adventure-mode-btn"
            onClick={() => {
              toggleMenu(false);
              startAdventureMode();
            }}
            style={{
              background: 'linear-gradient(to right, #6d4c41, #ffa000)',
              border: '1px solid #ffd54f',
              padding: '1rem',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              boxShadow: '0 0 10px rgba(255, 160, 0, 0.5)',
              color: 'white',
              marginTop: '10px'
            }}
          >
            🏆 Adventure Mode
          </button>
        </div>
      </div>

      {state.adventureModeActive && (
        <div className="menu-section">
          <h3>Active Mode</h3>
          <button className="action-button" style={{ backgroundColor: '#4a0e0e', borderColor: '#ff4444' }} onClick={handleQuitAdventure}>
            Quit Adventure Mode
          </button>
        </div>
      )}

      {state.demoModeActive && (
        <div className="menu-section">
          <h3>Active Mode</h3>
          <button className="action-button" style={{ backgroundColor: '#4a0e0e', borderColor: '#ff4444' }} onClick={handleQuitDemo}>
            Quit Virtual Tabletop Mode
          </button>
        </div>
      )}

      {state.gauntletModeActive && (
        <div className="menu-section">
          <h3>Active Mode</h3>
          <button className="action-button" style={{ backgroundColor: '#4a0e0e', borderColor: '#ff4444' }} onClick={handleQuitGauntlet}>
            Quit Gauntlet Mode
          </button>
        </div>
      )}

      {window.gauntletTutorialActive && (
        <div className="menu-section">
          <h3>Tutorial</h3>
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
        </div>
      )}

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
        <h3>Map Tools</h3>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
          <button
            className="action-button"
            onClick={() => {
              dispatch({ type: 'ENTER_WALL_DRAWING_MODE' });
              toggleMenu(false);
            }}
            style={{
              flex: 1,
              background: 'linear-gradient(to right, #2c3e50, #3498db)',
              border: '1px solid #3498db'
            }}
          >
            🖊️ Draw Walls
          </button>
          <button
            className="action-button"
            onClick={() => setShowImportDialog(true)}
            style={{
              flex: 1,
              background: 'linear-gradient(to right, #4a90e2, #003973)',
              border: '1px solid #4a90e2'
            }}
          >
            📤 Import Map
          </button>
        </div>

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
                // Regular map selection (including imported maps)
                setMap(selectedValue);
              }
            }}
          >
            <optgroup label="─── Built-in Maps ───">
              {availableMaps.filter(m => !m.isImported).map(map => (
                <option key={map.value} value={map.value}>
                  {map.name}
                </option>
              ))}
            </optgroup>

            {availableMaps.some(m => m.isImported) && (
              <optgroup label="─── Imported Maps ───">
                {availableMaps.filter(m => m.isImported).map(map => (
                  <option key={map.value} value={map.value}>
                    {map.name}
                  </option>
                ))}
              </optgroup>
            )}

            {availableJsonFiles.length > 0 && (
              <optgroup label="─── Custom Wall Data ───">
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
        <h3>Quick Actions</h3>
        <button
          className="action-button"
          onClick={resetHudPositions}
          title="Reset all HUDs to their default positions"
        >
          Reset HUD Positions
        </button>
      </div>
    </>
  );

  const renderDisplaySettings = () => (
    <>
      <div className="menu-section">
        <h3>Grid Settings</h3>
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
                onChange={(e) => updateGridConfiguration({ gridColumns: parseInt(e.target.value) })}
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
                onChange={(e) => updateGridConfiguration({ gridRows: parseInt(e.target.value) })}
              />
            </label>
          </>
        )}
      </div>

      <div className="menu-section">
        <h3>HUD Settings</h3>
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
          Popup Transparency: {(state.settings.popupTransparency * 100).toFixed(0)}%
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={state.settings.popupTransparency || 0}
            onChange={(e) => handleSettingChange('popupTransparency', parseFloat(e.target.value))}
          />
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
      </div>

      <div className="menu-section">
        <h3>Fog of War</h3>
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
        <h3>Performance & Visuals</h3>
        <label>
          Anime4K Map Upscaling:
          <select
            value={state.settings.anime4KMode || ''}
            onChange={(e) => handleSettingChange('anime4KMode', e.target.value || null)}
          >
            <option value="">Disabled</option>
            <option value="A">Restore + Sharpen (A, Balanced)</option>
            <option value="B">Soft Restore (B, Fewer Halos)</option>
            <option value="C">Denoise + Upscale (C, Clean Sources)</option>
            <option value="AA">Strong Restore + Sharpen (A+A)</option>
            <option value="BB">Strong Soft Restore (B+B)</option>
            <option value="CA">Denoise, Restore + Sharpen (C+A)</option>
          </select>
        </label>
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
      </div>
    </>
  );

  const renderAudioSettings = () => (
    <>
      <div className="menu-section">
        <h3>Volume Controls</h3>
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
      </div>

      <div className="menu-section">
        <h3>Audio Features</h3>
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
      </div>

      <div className="menu-section">
        <h3>Music Player</h3>
        <MusicPlayerInMenu />
        <label>
          <input
            type="checkbox"
            checked={state.showMusicWidget}
            onChange={toggleMusicWidget}
          />
          Show Music Widget
        </label>
      </div>
    </>
  );

  const renderGameplaySettings = () => (
    <>
      <div className="menu-section">
        <h3>Combat Settings</h3>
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
          <input
            type="checkbox"
            checked={state.settings.enableEnemyAI !== false}
            onChange={(e) => handleSettingChange('enableEnemyAI', e.target.checked)}
          />
          Enable Enemy AI
          <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
            ℹ️ If disabled, monsters wait for GM input
          </div>
        </label>
      </div>

      <div className="menu-section">
        <h3>Movement</h3>
        <label>
          Player Drag Style:
          <select
            value={state.settings.playerDragStyle || 'classic'}
            onChange={(e) => handleSettingChange('playerDragStyle', e.target.value)}
          >
            <option value="classic">Classic Snap</option>
            <option value="lift">Lift & Drop</option>
            <option value="spring">Elastic Spring</option>
            <option value="ghost">Ghost Trail</option>
            <option value="inertia">Ice Drift (Inertia)</option>
            <option value="heavy">Heavy Grasp</option>
          </select>
        </label>
        <label>
          NPC Animation Style:
          <select
            value={state.settings.npcAnimationStyle || 'slide'}
            onChange={(e) => handleSettingChange('npcAnimationStyle', e.target.value)}
          >
            <option value="slide">Ease-in-out Slide & Bump</option>
            <option value="hop">Arcing Hop</option>
            <option value="teleport">Teleport / Blink</option>
            <option value="stalking">Shadow Step / Stalking</option>
            <option value="scurry">Scurry / Rush</option>
            <option value="leap">Leap & Smash</option>
            <option value="ethereal">Phase Shift / Ethereal</option>
            <option value="burrow">Burrowing</option>
            <option value="marching">Marching</option>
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
      </div>


    </>
  );

  const renderInputSettings = () => (
    <>
      <div className="menu-section">
        <h3>Touch Features</h3>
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
          Touch Keyboard Position:
          <select
            value={state.settings.touchKeyboardPositionMode || 'auto'}
            onChange={(e) => handleSettingChange('touchKeyboardPositionMode', e.target.value)}
          >
            <option value="auto">Auto (Detect Location)</option>
            <option value="top">Force Top (Rotated 180°)</option>
            <option value="bottom">Force Bottom (Standard)</option>
          </select>
          <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
            ℹ️ Overrides automatic placement logic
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
            ✅ TouchKeyboard (Gauntlet mode)<br />
            ✅ Drag-scroll with momentum<br />
            ✅ Pinch-to-zoom on game board<br />
            ✅ Multi-touch character selection<br />
            ✅ Touch token movement<br />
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
        <label>
          <input
            type="checkbox"
            checked={state.settings.tokenLongPressMenuEnabled !== false}
            onChange={(e) => handleSettingChange('tokenLongPressMenuEnabled', e.target.checked)}
          />
          Enable Token Long-Press Menu
          <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
            ℹ️ Long-press a token to open the context menu (same as right-click)
          </div>
        </label>
        {state.settings.tokenLongPressMenuEnabled !== false && (
          <label style={{ marginTop: '0.5rem', display: 'block' }}>
            Long-Press Duration: {(state.settings.tokenLongPressDuration || 2000) / 1000}s
            <input
              type="range"
              min="1000"
              max="5000"
              step="500"
              value={state.settings.tokenLongPressDuration || 2000}
              onChange={(e) => handleSettingChange('tokenLongPressDuration', parseInt(e.target.value))}
              style={{ width: '100%', marginTop: '0.5rem' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8em', color: '#888' }}>
              <span>1s</span>
              <span>2s</span>
              <span>3s</span>
              <span>4s</span>
              <span>5s</span>
            </div>
          </label>
        )}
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
    </>
  );

  const renderCharactersSettings = () => (
    <>
      <div className="menu-section">
        <h3>Player Characters</h3>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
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
        <h3>Dummy Token Configuration</h3>
        <DummyTokenConfig />
      </div>
    </>
  );

  const renderGMSettings = () => (
    <>
      <div className="menu-section">
        <h3>Gamemaster Controls</h3>
        <label style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
          <input
            type="checkbox"
            checked={state.settings.showExactHpToPlayers}
            onChange={(e) => updateSettings({ showExactHpToPlayers: e.target.checked })}
            style={{ marginRight: '10px' }}
          />
          Show Exact Enemy HP to Players
          <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
            ℹ️ If unchecked, players see descriptors like "Near Death" instead
          </div>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
          <input
            type="checkbox"
            checked={state.settings.suggestMonsterActions}
            onChange={(e) => updateSettings({ suggestMonsterActions: e.target.checked })}
            style={{ marginRight: '10px' }}
          />
          Show Suggested Monster Actions
          <div style={{ marginLeft: '1rem', fontSize: '0.9em', color: '#aaa' }}>
            ℹ️ When combat is active, prompts the GM with tactical AI suggestions on monster turns
          </div>
        </label>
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
        <button className="action-button" onClick={() => setView('tabs')}>Cancel</button>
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
      <div className="save-list" style={{ maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
                {/* Show Gauntlet-specific info or regular map info */}
                {save.metadata.isGauntletMode && save.metadata.gauntletInfo ? (
                  <>
                    <div style={{ color: '#9932cc', fontWeight: 'bold' }}>⚔️ Gauntlet Mode</div>
                    <div>{save.metadata.gauntletInfo.phaseDescription}</div>
                    <div style={{ fontSize: '0.85em', marginTop: '3px' }}>
                      Party: {save.metadata.gauntletInfo.partyCharacterNames?.join(', ') || 'No party'}
                    </div>
                  </>
                ) : (
                  <>
                    <div>Map: {save.metadata.mapName}</div>
                    <div>Characters: {save.metadata.characterCount}</div>
                  </>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '5px', marginTop: '10px' }}>
              <button className="action-button" style={{ padding: '5px 10px', fontSize: '0.9em' }} onClick={() => handleLoadGame(save)}>Load</button>
              <button className="action-button" style={{ padding: '5px 10px', fontSize: '0.9em', backgroundColor: '#4a0e0e' }} onClick={() => handleDeleteSave(save.metadata.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <button className="action-button" style={{ marginTop: '15px' }} onClick={() => setView('tabs')}>Back</button>
    </div>
  );

  // Main render logic
  if (tabId === 'save') {
    return renderSaveView();
  }

  if (tabId === 'load') {
    return renderLoadView();
  }

  if (tabId === 'network') {
    return <NetworkMenu />;
  }

  // Tab-based content
  switch (tabId) {
    case 'game':
      return renderGameManagement();
    case 'display':
      return renderDisplaySettings();
    case 'audio':
      return renderAudioSettings();
    case 'gameplay':
      return renderGameplaySettings();
    case 'input':
      return renderInputSettings();
    case 'characters':
      return renderCharactersSettings();
    case 'gm':
      return renderGMSettings();
    default:
      return <div>Unknown tab</div>;
  }
};

export default MenuTabContent;
