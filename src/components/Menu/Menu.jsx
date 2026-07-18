import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext/index';
import { useGauntletOptional } from '../../context/GauntletContext';
import { useCharactermancer } from '../Charactermancer/CharactermancerContext';
import { useMusicScanner, flattenMusicTracks } from '../../utils/musicScanner';
import { useSharedMusicPlayer } from '../../hooks/useSharedMusicPlayer';
import { useDragScroll } from '../../hooks/useDragScroll';
import sfxManager from '../../utils/sfxManager';
import DummyTokenConfig from '../DummyToken/DummyTokenConfig';
import { createLevel10Fighter, createSampleFighter } from '../../models/PlayerCharacter';
import { getSaves, saveGame, deleteSave, prepareLoadState, prepareModeLoadData } from '../../utils/saveSystem';
import NetworkMenu from './NetworkMenu';
import MenuTabs from './MenuTabs';
import MenuTabContent from './MenuTabContent';
import './Menu.css';
import './MenuTabs.css';
import { getAvailableJsonFiles, loadJsonWallData, parseJsonWallData } from '../../utils/jsonWallLoader';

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
  { name: 'The Sigil Sanctum - Ruined First Floor', value: 'sigil-sanctum-ruined-first-floor', hasWalls: true, hasSound: true },
  // Campaign Maps
  { name: 'Oakhaven Village - 3D Fortress', value: 'campaign/demo_village/village/oakhaven-3d-roofed-gameplay', hasWalls: false, hasSound: false },
  { name: 'Demo Village - City Fortress', value: 'campaign/demo_village/village/city1-fortress', hasWalls: false, hasSound: false },
  { name: 'Whispering Woods - Old Trail Camp', value: 'campaign/demo_village/whispering_woods/whispering-woods-old-trail-camp', hasWalls: false, hasSound: false },
  { name: 'Whispering Woods - Moonwell Ruins', value: 'campaign/demo_village/whispering_woods/whispering-woods-moonwell-ruins', hasWalls: false, hasSound: false },
  { name: 'Mountain Pass Cave - Covered', value: 'campaign/demo_village/mountain_pass/mountain-pass-cave-covered', hasWalls: false, hasSound: false },
  { name: 'Mountain Pass Cave - Roofless', value: 'campaign/demo_village/mountain_pass/mountain-pass-cave-roofless', hasWalls: false, hasSound: false }
];

const Menu = () => {
  const {
    state,
    dispatch,
    updateSettings,
    updateGridConfiguration,
    startCombat,
    endCombat,
    setVisionSystem,
    setMap,
    resetHudPositions,
    toggleMenu,
    toggleMusicWidget,
    enterVirtualTabletop,
    endDemoMode,
    startGauntletMode,
    endGauntletMode,
    startAdventureMode,
    endAdventureMode,
    captureScreenshot
  } = useGame();
  const gauntletContext = useGauntletOptional();
  const charactermancer = useCharactermancer();
  const [saveName, setSaveName] = useState('');
  const [saves, setSaves] = useState([]);
  const [loadingSave, setLoadingSave] = useState(false);
  const [availableJsonFiles, setAvailableJsonFiles] = useState([]);
  const [selectedJsonFile, setSelectedJsonFile] = useState('');
  const [loadingJson, setLoadingJson] = useState(false);
  const menuContentRef = useRef(null);
  const saveListRef = useRef(null);
  const [activeTab, setActiveTab] = useState('game');
  const [currentView, setCurrentView] = useState('tabs'); // 'tabs', 'save', 'load', 'network'
  const [importedMaps, setImportedMaps] = useState([]);

  // Load imported maps on mount
  useEffect(() => {
    const loadImportedMaps = async () => {
      if (window.electronAPI) {
        try {
          const maps = await window.electronAPI.getImportedMaps();
          setImportedMaps(maps);
        } catch (error) {
          console.error('Failed to load imported maps:', error);
        }
      }
    };
    loadImportedMaps();
  }, []);

  const handleMapImport = (newMap) => {
    setImportedMaps(prev => [...prev, newMap]);
    // Optionally auto-select the new map
    setMap(newMap.value || newMap.path);
    toggleMenu(false);
  };

  // Combine default maps with imported maps
  const allMaps = [
    ...availableMaps,
    ...importedMaps.map(map => ({
      name: map.name,
      value: map.path, // Use the web-accessible path
      hasWalls: false, // Imported maps default to no walls initially
      hasSound: false,
      isImported: true,
      gridConfig: map.gridConfig
    }))
  ];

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

      // If in Gauntlet mode, merge GauntletContext state into gauntletState
      let stateToSave = state;
      if (state.gauntletModeActive && gauntletContext) {
        const gauntletCtxState = gauntletContext.state;
        stateToSave = {
          ...state,
          gauntletState: {
            ...state.gauntletState,
            // Merge critical GauntletContext fields for proper restoration
            step: gauntletCtxState.phase, // Save phase as step for consistency
            phase: gauntletCtxState.phase,
            wave: gauntletCtxState.wave,
            partyGold: gauntletCtxState.partyGold,
            sponsorTokens: gauntletCtxState.sponsorTokens,
            favor: gauntletCtxState.crowdFavor,
            crowdFavor: gauntletCtxState.crowdFavor,
            selectedModifiers: gauntletCtxState.selectedModifiers,
            rewardMultiplier: gauntletCtxState.rewardMultiplier,
            factionStandings: gauntletCtxState.factionStandings,
            groupFactionStandings: gauntletCtxState.groupFactionStandings,
            individualFactionStandings: gauntletCtxState.individualFactionStandings,
            playerMissions: gauntletCtxState.playerMissions,
            activeSponsor: gauntletCtxState.activeSponsor,
            sponsorBoons: gauntletCtxState.sponsorBoons,
            goals: gauntletCtxState.secretGoals,
            merchantInventories: gauntletCtxState.merchantInventories,
            merchantPreviousPurchases: gauntletCtxState.merchantPreviousPurchases || [],
            merchantRelations: gauntletCtxState.merchantRelations,
            playerStorage: gauntletCtxState.playerStorage,
            restActivitiesUsed: gauntletCtxState.restActivitiesUsed,
            tavernEvents: gauntletCtxState.tavernEvents,
            shopInventory: gauntletCtxState.shopInventory,
            shopRefreshed: gauntletCtxState.shopRefreshed,
            completedEncounters: gauntletCtxState.completedEncounters,
            lastEncounterResult: gauntletCtxState.lastEncounterResult,
            gauntletLogs: gauntletCtxState.gauntletLogs,
            partyCharacterIds: gauntletCtxState.partyCharacterIds,
            playTime: gauntletCtxState.playTimeSeconds,
            combatActive: gauntletCtxState.combatActive
          }
        };
      }

      saveGame(saveName || undefined, stateToSave, screenshot, {
        gauntletContextState: state.gauntletModeActive && gauntletContext ? gauntletContext.state : null
      });
      setCurrentView('tabs');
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
        const modeLoadData = prepareModeLoadData(save);

        // If this is a Gauntlet mode save, restore the dedicated GauntletContext too.
        if (hydratedState.gauntletModeActive && gauntletContext) {
          const savedGauntletContext = modeLoadData.gauntletContextState;
          const gauntletState = savedGauntletContext || hydratedState.gauntletState || {};

          const gauntletSaveData = {
            gauntlet: {
              ...gauntletState,
              phase: gauntletState.phase || gauntletState.step || 'hub',
              wave: gauntletState.wave || 1,
              partyGold: gauntletState.partyGold || 50,
              sponsorTokens: gauntletState.sponsorTokens || 0,
              crowdFavor: gauntletState.crowdFavor || gauntletState.favor || 50,
              selectedModifiers: gauntletState.selectedModifiers || [],
              rewardMultiplier: gauntletState.rewardMultiplier || 1.0,
              factionStandings: gauntletState.factionStandings || {},
              groupFactionStandings: gauntletState.groupFactionStandings || gauntletState.factionStandings || {},
              individualFactionStandings: gauntletState.individualFactionStandings || {},
              playerMissions: gauntletState.playerMissions || {},
              activeSponsor: gauntletState.activeSponsor || null,
              sponsorBoons: gauntletState.sponsorBoons || [],
              secretGoals: gauntletState.secretGoals || gauntletState.goals || {},
              merchantInventories: gauntletState.merchantInventories || {},
              merchantPreviousPurchases: gauntletState.merchantPreviousPurchases || [],
              merchantRelations: gauntletState.merchantRelations || {},
              playerStorage: gauntletState.playerStorage || {},
              playerMerchantInventories: gauntletState.playerMerchantInventories || {},
              playerHaggleResults: gauntletState.playerHaggleResults || {},
              restActivitiesUsed: gauntletState.restActivitiesUsed || {},
              tavernEvents: gauntletState.tavernEvents || [],
              shopInventory: gauntletState.shopInventory || [],
              shopRefreshed: gauntletState.shopRefreshed || false,
              completedEncounters: gauntletState.completedEncounters || [],
              lastEncounterResult: gauntletState.lastEncounterResult || null,
              gauntletLogs: gauntletState.gauntletLogs || [],
              partyCharacterIds: gauntletState.partyCharacterIds || [],
              builtBuildings: gauntletState.builtBuildings || {},
              buildProposals: gauntletState.buildProposals || [],
              activeProposal: gauntletState.activeProposal || null,
              maxBuildings: gauntletState.maxBuildings || 10,
              battlesWonWithoutFleeing: gauntletState.battlesWonWithoutFleeing || 0,
              completedSecretGoals: gauntletState.completedSecretGoals || [],
              completedRestEncounters: gauntletState.completedRestEncounters || {},
              activeBuildingEvents: gauntletState.activeBuildingEvents || [],
              buildingRecords: gauntletState.buildingRecords || {},
              hallOfFamePoints: gauntletState.hallOfFamePoints || {},
              milestonesAwarded: gauntletState.milestonesAwarded || {},
              pendingSkillPoints: gauntletState.pendingSkillPoints || gauntletState.pendingSkillPointAwards || {},
              pendingAbilityPoints: gauntletState.pendingAbilityPoints || gauntletState.pendingAbilityPointAwards || {},
              activeSigningCeremony: gauntletState.activeSigningCeremony || gauntletState.signingCeremony || null,
              liarsDiceLobbies: gauntletState.liarsDiceLobbies || {},
              showShop: gauntletState.showShop || false,
              showFactionSelector: gauntletState.showFactionSelector || false,
              selectorCharacterId: gauntletState.selectorCharacterId || null,
              announcerMessage: gauntletState.announcerMessage || null,
              announcerType: gauntletState.announcerType || null,
              factionQuest: gauntletState.factionQuest || undefined
            },
            playTime: gauntletState.playTimeSeconds || gauntletState.playTime || 0
          };

          // Dispatch restore to GauntletContext
          gauntletContext.dispatch({ type: 'RESTORE_GAUNTLET_STATE', payload: gauntletSaveData });
        }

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
      const updatedSaves = getSaves();
      setSaves(updatedSaves); // Refresh list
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

  const handleQuitAdventure = () => {
    if (window.confirm('Are you sure you want to quit the Adventure? All progress will be lost.')) {
      endAdventureMode();
      toggleMenu(false);
    }
  };

  if (!state.menuOpen) {
    return null;
  }

  // Tab definitions for the new tabbed interface
  const availableTabs = [
    { id: 'game', label: 'Game', tooltip: 'Game management and modes' },
    { id: 'display', label: 'Display', tooltip: 'Visual and grid settings' },
    { id: 'audio', label: 'Audio', tooltip: 'Sound and music controls' },
    { id: 'gameplay', label: 'Gameplay', tooltip: 'Combat and movement settings' },
    { id: 'input', label: 'Input', tooltip: 'Touch and gesture controls' },
    { id: 'characters', label: 'Characters', tooltip: 'Player characters and testing' }
  ];

  // Add GM Menu if user is the game master
  if (state.networkState?.role === 'gamemaster' || !state.networkState?.connected) {
    availableTabs.push({ id: 'gm', label: 'GM Menu', tooltip: 'Game Master exclusive settings' });
  }

  // Override setView for backward compatibility
  const setView = (view) => {
    if (view === 'main') {
      setCurrentView('tabs');
    } else {
      setCurrentView(view);
    }
  };

  const renderTabbedView = () => (
    <>
      <MenuTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        availableTabs={availableTabs}
      />

      <div className="tab-content">
        <MenuTabContent
          tabId={activeTab}
          state={state}
          handleSettingChange={handleSettingChange}
          handleCombatToggle={handleCombatToggle}
          toggleMusicWidget={toggleMusicWidget}
          resetHudPositions={resetHudPositions}
          setView={setView}
          handleSaveGame={handleSaveGame}
          handleLoadGame={handleLoadGame}
          handleQuitDemo={handleQuitDemo}
          handleQuitGauntlet={handleQuitGauntlet}
          handleQuitAdventure={handleQuitAdventure}
          handleLoadCustomJsonWalls={handleLoadCustomJsonWalls}
          allMaps={allMaps}
          availableMaps={availableMaps}
          availableJsonFiles={availableJsonFiles}
          selectedJsonFile={selectedJsonFile}
          setSelectedJsonFile={setSelectedJsonFile}
          loadingJson={loadingJson}
          saveName={saveName}
          setSaveName={setSaveName}
          saves={saves}
          loadingSave={loadingSave}
          handleDeleteSave={handleDeleteSave}
          enterVirtualTabletop={enterVirtualTabletop}
          startGauntletMode={startGauntletMode}
          startAdventureMode={startAdventureMode}
          gauntletContext={gauntletContext}
          charactermancer={charactermancer}
          dispatch={dispatch}
          toggleMenu={toggleMenu}
          updateSettings={updateSettings}
          updateGridConfiguration={updateGridConfiguration}
          setMap={setMap}
          captureScreenshot={captureScreenshot}
          endDemoMode={endDemoMode}
          endGauntletMode={endGauntletMode}
          endAdventureMode={endAdventureMode}
          setVisionSystem={setVisionSystem}
          setShowImportDialog={(val) => dispatch({ type: 'TOGGLE_IMPORT_DIALOG', payload: val })}
        />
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
        <button className="action-button" onClick={() => setCurrentView('tabs')}>Cancel</button>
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
                {/* Show Gauntlet-specific info or regular map info */}
                {save.metadata.isGauntletMode && save.metadata.gauntletInfo ? (
                  <>
                    <div style={{ color: '#9932cc', fontWeight: 'bold' }}>⚔️ Gauntlet Mode</div>
                    <div>{save.metadata.gauntletInfo.phaseDescription}</div>
                    <div style={{ fontSize: '0.85em', marginTop: '3px' }}>
                      Party: {save.metadata.gauntletInfo.partyCharacterNames?.join(', ') || 'No party'}
                    </div>
                    {save.metadata.gauntletInfo.builtBuildingCount !== undefined && (
                      <div style={{ fontSize: '0.85em', marginTop: '3px' }}>
                        Settlement: {save.metadata.gauntletInfo.builtBuildingCount} buildings
                      </div>
                    )}
                  </>
                ) : save.metadata.isAdventureMode && save.metadata.adventureInfo ? (
                  <>
                    <div style={{ color: '#ffa000', fontWeight: 'bold' }}>Adventure Mode</div>
                    <div>{save.metadata.adventureInfo.phaseDescription}</div>
                    <div>Map: {save.metadata.mapName}</div>
                  </>
                ) : (
                  <>
                    <div style={{ color: '#7dd3fc', fontWeight: 'bold' }}>
                      {save.metadata.gameModeLabel || 'Normal VTT'}
                    </div>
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
      <button className="action-button" style={{ marginTop: '15px' }} onClick={() => setCurrentView('tabs')}>Back</button>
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
          {currentView === 'tabs' && renderTabbedView()}
          {currentView === 'save' && renderSaveView()}
          {currentView === 'load' && renderLoadView()}
          {currentView === 'network' && <NetworkMenu onBack={() => setCurrentView('tabs')} />}
        </div>
      </div>
    </div>
  );
};

export default Menu;
