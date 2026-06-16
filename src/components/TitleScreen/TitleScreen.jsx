/**
 * TitleScreen - Intro screen for players connecting via network/internet
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import './TitleScreen.css';

const TITLE_IMAGES = ['/assets/titles/title_screens/into1.webp'];
const LOGO_PATH = '/assets/titles/logo/FrameQuest_logo.webp';

// Persist name across sessions
const getSavedName = () => {
  try { return localStorage.getItem('fq_playerName') || ''; } catch { return ''; }
};
const saveName = (name) => {
  try { localStorage.setItem('fq_playerName', name); } catch {}
};

const TitleScreen = ({ onDismiss }) => {
  const {
    state, connectToServer, changeLobbyRole, startGlobalSession,
    openTunnel, closeTunnel, getTunnelStatus, toggleMenu
  } = useGame();

  const saved = getSavedName();
  const [playerName, setPlayerName] = useState(() => {
    if (saved) return saved;
    const names = ['Adventurer', 'Hero', 'Warrior', 'Mage', 'Rogue', 'Cleric', 'Paladin', 'Ranger', 'Bard', 'Druid'];
    const n = `${names[Math.floor(Math.random() * names.length)]}${Math.floor(Math.random() * 1000)}`;
    saveName(n);
    return n;
  });
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [nextBgIndex, setNextBgIndex] = useState(1);
  const [transitioning, setTransitioning] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [serverUrl, setServerUrl] = useState('');
  const intervalRef = useRef(null);
  const autoConnectAttempted = useRef(false);

  const {
    connected, connecting, roomCode: currentRoom,
    serverPlayers = [], tunnel, playerId, connectionError
  } = state.networkState;

  // Auto-dismiss lobby when player joins a room (game started)
  const [gameStarting, setGameStarting] = useState(false);
  useEffect(() => {
    if (currentRoom && !gameStarting) {
      setGameStarting(true);
      console.log('[TitleScreen] Room joined:', currentRoom, '- dismissing in 2s');
      // Brief delay so the player sees the "Game Starting" message
      const timer = setTimeout(() => {
        console.log('[TitleScreen] Calling onDismiss now');
        if (onDismiss) onDismiss();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [currentRoom, gameStarting, onDismiss]);

  const tunnelStatus = tunnel?.status || 'closed';
  const tunnelUrl = tunnel?.url || null;

  const isBrowserPlayer = !window.electronAPI && window.location.port !== '5173' && window.location.port !== '3000';
  const isLocaltunnel = window.location.hostname.endsWith('.loca.lt');

  const getDefaultServerUrl = useCallback(() => {
    const loc = window.location;
    // Tunnel URLs (no port or non-standard)
    if (loc.hostname.endsWith('.loca.lt') || loc.hostname.endsWith('.ngrok.io') || loc.hostname.endsWith('.trycloudflare.com') || loc.hostname.endsWith('.cfargotunnel.com')) {
      return `wss://${loc.host}`;
    }
    // Loaded from game server (port 8080 etc)
    if (loc.port && loc.port !== '5173' && loc.port !== '3000') {
      const wsProtocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProtocol}//${loc.host}`;
    }
    // Default
    return `ws://${window.location.hostname}:8080`;
  }, []);

  // Set default server URL
  useEffect(() => {
    if (!serverUrl) setServerUrl(getDefaultServerUrl());
  }, []);

  // Save name when it changes
  const handleNameChange = (e) => {
    const n = e.target.value;
    setPlayerName(n);
    saveName(n);
  };

  // Auto-connect for browser players (only once)
  useEffect(() => {
    if (isBrowserPlayer && !connected && !connecting && playerName && !autoConnectAttempted.current) {
      autoConnectAttempted.current = true;
      const url = getDefaultServerUrl();
      console.log('[TitleScreen] Auto-connecting to:', url, 'as', playerName);
      connectToServer(url, playerName);
    }
  }, [isBrowserPlayer, playerName, connected, connecting]);

  // Request tunnel status when connected
  useEffect(() => {
    if (connected && getTunnelStatus) getTunnelStatus();
  }, [connected]);

  // Rotate background images
  useEffect(() => {
    if (TITLE_IMAGES.length <= 1) return;
    intervalRef.current = setInterval(() => {
      setTransitioning(true);
      setTimeout(() => {
        setCurrentBgIndex(prev => (prev + 1) % TITLE_IMAGES.length);
        setTransitioning(false);
      }, 2000);
      setNextBgIndex(prev => (prev + 1) % TITLE_IMAGES.length);
    }, 8000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const handleQuickConnect = () => {
    if (!playerName) return;
    saveName(playerName);
    connectToServer(`ws://${window.location.hostname}:8080`, playerName);
  };

  const handleCustomConnect = () => {
    if (!serverUrl || !playerName) return;
    saveName(playerName);
    connectToServer(serverUrl, playerName);
  };

  const randomizeName = () => {
    const names = ['Adventurer', 'Hero', 'Warrior', 'Mage', 'Rogue', 'Cleric', 'Paladin', 'Ranger', 'Bard', 'Druid', 'Monk', 'Sorcerer', 'Warlock', 'Wizard', 'Fighter', 'Barbarian'];
    const n = `${names[Math.floor(Math.random() * names.length)]}${Math.floor(Math.random() * 1000)}`;
    setPlayerName(n);
    saveName(n);
  };

  const handleToggleTunnel = () => {
    if (tunnelStatus === 'open') closeTunnel();
    else if (tunnelStatus === 'closed' || tunnelStatus === 'error') openTunnel();
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  // Determine the role for a player (default is 'player' if not set)
  const getPlayerRole = (p) => p.lobbyRole || 'player';

  // Debug: log render conditions
  console.log('[TitleScreen] Render state:', { connected, connecting, currentRoom, isBrowserPlayer, playerCount: serverPlayers.length, playerId });

  return (
    <div className="title-screen">
      {/* Background */}
      <div className="title-bg-layer" style={{
        backgroundImage: `url(${TITLE_IMAGES[currentBgIndex]})`,
        opacity: transitioning ? 0 : 1
      }} />
      {TITLE_IMAGES.length > 1 && (
        <div className="title-bg-layer" style={{
          backgroundImage: `url(${TITLE_IMAGES[nextBgIndex]})`,
          opacity: transitioning ? 1 : 0
        }} />
      )}
      <div className="title-bg-overlay" />

      {/* Logo */}
      <div className="title-logo">
        <img src={LOGO_PATH} alt="FrameQuest" />
      </div>

      {/* Settings */}
      <button className="title-settings-btn" onClick={() => toggleMenu()} title="Settings (M)">⚙️</button>

      {/* Main panel - FORCED VISIBLE with inline styles */}
      <div style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 999999,
        width: '90%',
        maxWidth: '420px',
        pointerEvents: 'auto'
      }}>
        <div style={{
          background: 'rgba(10, 10, 30, 0.95)',
          border: '2px solid rgba(100, 200, 255, 0.4)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 8px 40px rgba(0, 0, 0, 0.7)',
          maxHeight: '80vh',
          overflowY: 'auto',
          color: '#eee',
          fontFamily: 'Segoe UI, system-ui, sans-serif'
        }}>

          {/* Name */}
          <div className="title-section">
            <label className="title-label">Your Name</label>
            <div className="title-name-row">
              <input type="text" value={playerName} onChange={handleNameChange} placeholder="Enter your name" className="title-input" />
              <button onClick={randomizeName} className="title-btn-icon" title="Random name">🎲</button>
            </div>
          </div>

          {/* Connection */}
          {!connected && !connecting && (
            <div className="title-section">
              <button onClick={handleQuickConnect} className="title-btn-primary">🔌 Connect to Server</button>
              <div className="title-advanced-toggle" onClick={() => setShowAdvanced(!showAdvanced)}>
                <span style={{ transform: showAdvanced ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s', display: 'inline-block' }}>▶</span>
                Custom Server URL
              </div>
              {showAdvanced && (
                <div className="title-advanced">
                  <input type="text" value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="ws://192.168.1.x:8080" className="title-input" />
                  <button onClick={handleCustomConnect} className="title-btn-secondary">Connect</button>
                </div>
              )}
              {connectionError && <div className="title-error">⚠️ {connectionError}</div>}
              {isLocaltunnel && connectionError && (
                <div className="title-error" style={{ marginTop: '6px', background: 'rgba(255,193,7,0.1)', borderColor: 'rgba(255,193,7,0.2)', color: '#FFC107' }}>
                  💡 localtunnel connection issue? The splash page may be blocking WebSocket connections. 
                  Try refreshing the page, or ask the host to use bore tunnel instead.
                </div>
              )}
            </div>
          )}

          {/* Connecting */}
          {connecting && (
            <div className="title-section" style={{ textAlign: 'center', padding: '20px 0' }}>
              <div className="spinner" style={{ margin: '0 auto 10px' }}></div>
              <p style={{ color: '#aaa', margin: 0 }}>Connecting...</p>
            </div>
          )}

          {/* Lobby */}
          {connected && !currentRoom && (
            <>
              <div className="title-connected-bar" style={{ border: '2px solid lime' }}>
                <span>✅ Connected — Lobby Active</span>
                {tunnelStatus === 'open' && <span className="title-online-badge">🌐 Online</span>}
              </div>

              {/* Online Mode */}
              {!isBrowserPlayer && (
                <div className="title-section title-online-section">
                  <div className="title-online-row">
                    <span>🌐 Online Mode</span>
                    <button onClick={handleToggleTunnel} disabled={tunnelStatus === 'opening'}
                      className={tunnelStatus === 'open' ? 'title-btn-small title-btn-stop' : 'title-btn-small title-btn-start'}>
                      {tunnelStatus === 'open' ? 'Stop' : tunnelStatus === 'opening' ? '...' : 'Start'}
                    </button>
                  </div>
                  {tunnelStatus === 'open' && tunnelUrl && (
                    <>
                      <div className="title-tunnel-url">
                        <code>{tunnelUrl}</code>
                        <button onClick={() => copyToClipboard(tunnelUrl)} className="title-btn-icon">📋</button>
                      </div>
                      {tunnel?.fullUrl && tunnel.fullUrl !== tunnelUrl && (
                        <div style={{ marginTop: '4px', fontSize: '0.7em', color: '#666' }}>
                          Full: <code style={{ color: '#666', wordBreak: 'break-all' }}>{tunnel.fullUrl}</code>
                        </div>
                      )}
                    </>
                  )}
                  {tunnelStatus === 'opening' && (
                    <div style={{ textAlign: 'center', padding: '8px 0' }}>
                      <div className="spinner" style={{ margin: '0 auto 4px', width: '16px', height: '16px' }}></div>
                      <span style={{ fontSize: '0.75em', color: '#FFC107' }}>Setting up tunnel...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Show online URL for browser players too */}
              {isBrowserPlayer && tunnelStatus === 'open' && tunnelUrl && (
                <div className="title-section title-online-section">
                  <div style={{ fontSize: '0.85em', color: '#4CAF50', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🌐 Online</span>
                    <code style={{ flex: 1, fontSize: '0.85em', color: '#4CAF50', wordBreak: 'break-all' }}>{tunnelUrl}</code>
                  </div>
                </div>
              )}

              {/* Player List */}
              <div className="title-section">
                <label className="title-label">Players ({serverPlayers.length})</label>
                <div className="title-player-list">
                  {serverPlayers.length === 0 ? (
                    <div className="title-empty">Waiting for players...</div>
                  ) : (
                    serverPlayers.map(p => {
                      const role = getPlayerRole(p);
                      return (
                        <div key={p.id} className={`title-player-item ${p.id === playerId ? 'title-player-you' : ''}`}>
                          <span className="title-player-name">
                            {p.name || 'Unknown'}
                            {p.id === playerId && <span className="title-you-tag"> (you)</span>}
                          </span>
                          {!p.roomCode ? (
                            <div className="title-role-btns">
                              <button
                                onClick={() => changeLobbyRole(p.id, 'player')}
                                className={`title-role-btn ${role === 'player' ? 'active-player' : ''}`}
                              >Player</button>
                              <button
                                onClick={() => changeLobbyRole(p.id, 'gamemaster')}
                                className={`title-role-btn ${role === 'gamemaster' ? 'active-gm' : ''}`}
                              >GM</button>
                            </div>
                          ) : (
                            <span className="title-in-game-badge">In Game</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Start Game */}
              <button onClick={startGlobalSession} className="title-btn-start-game">▶ Start Game</button>
            </>
          )}

          {/* Game Starting / Joined Room */}
          {connected && currentRoom && (
            <>
              <div className="title-connected-bar">
                <span>🎮 Game in progress</span>
              </div>
              <div className="title-section" style={{ textAlign: 'center', padding: '10px 0' }}>
                <p style={{ color: '#4CAF50', margin: '0 0 10px', fontSize: '0.9rem' }}>
                  Room: <code style={{ color: '#aaa' }}>{currentRoom}</code>
                </p>
              </div>
              <button 
                onClick={() => { console.log('[TitleScreen] Manual Enter Game clicked'); if (onDismiss) onDismiss(); }} 
                className="title-btn-start-game"
              >
                🎲 Enter Game
              </button>
            </>
          )}
        </div>
      </div>

      {/* Keep original panel hidden for reference */}
      <div className="title-content" style={{ display: 'none' }}>
        <div className="title-panel"></div>
      </div>
    </div>
  );
};

export default TitleScreen;