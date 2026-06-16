/**
 * NetworkMenu Component - Single-screen progressive UI
 * Shows/hides sections based on connection state:
 * 1. Identity (always visible)
 * 2. Connection (when disconnected)
 * 3. Lobby (when connected, not in room)
 * 4. In Game (when in a room)
 */

import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import './NetworkMenu.css';
import networkManager from '../../systems/NetworkManager';

const NetworkMenu = ({ onBack }) => {
  const {
    state,
    connectToServer,
    hostRoom,
    joinRoom,
    leaveRoom,
    changeRole,
    changeLobbyRole,
    startGlobalSession,
    disconnectFromServer,
    openTunnel,
    closeTunnel,
    getTunnelStatus
  } = useGame();

  // --- State ---
  const [playerName, setPlayerName] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Network state from context
  const {
    connected, connecting, roomCode: currentRoom, role: currentRole,
    players, isHost, connectionError, serverPlayers = [], tunnel, playerId
  } = state.networkState;

  // Tunnel state
  const tunnelStatus = tunnel?.status || 'closed';
  const tunnelUrl = tunnel?.url || null;
  const tunnelWsUrl = tunnel?.wsUrl || null;
  const tunnelError = tunnel?.error || null;

  // Detect if loaded from game server (browser player mode)
  const isBrowserPlayer = !window.electronAPI && window.location.port !== '5173' && window.location.port !== '3000';

  // --- Auto-detect server URL ---
  const getDefaultServerUrl = () => {
    const loc = window.location;
    if (loc.port && loc.port !== '5173' && loc.port !== '3000') {
      const wsProtocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProtocol}//${loc.host}`;
    }
    if (loc.hostname.endsWith('.loca.lt') || loc.hostname.endsWith('.ngrok.io') || loc.hostname.endsWith('.trycloudflare.com') || loc.hostname.endsWith('.cfargotunnel.com')) {
      return `wss://${loc.host}`;
    }
    return state.networkState.serverUrl || `ws://${window.location.hostname}:8080`;
  };

  // --- Effects ---
  useEffect(() => {
    if (!playerName) {
      const names = ['Adventurer', 'Hero', 'Warrior', 'Mage', 'Rogue', 'Cleric', 'Paladin', 'Ranger'];
      setPlayerName(`${names[Math.floor(Math.random() * names.length)]}${Math.floor(Math.random() * 1000)}`);
    }
  }, []);

  useEffect(() => {
    if (!serverUrl) setServerUrl(getDefaultServerUrl());
  }, []);

  useEffect(() => {
    if (isBrowserPlayer && !connected && !connecting && playerName && serverUrl) {
      connectToServer(serverUrl, playerName);
    }
  }, [isBrowserPlayer, playerName]);

  useEffect(() => {
    if (connected && getTunnelStatus) getTunnelStatus();
  }, [connected]);

  // --- Handlers ---
  const handleQuickConnect = () => {
    if (!playerName) { alert('Please enter your name'); return; }
    connectToServer(`ws://${window.location.hostname}:8080`, playerName);
  };

  const handleCustomConnect = () => {
    if (!serverUrl || !playerName) { alert('Please enter server URL and name'); return; }
    connectToServer(serverUrl, playerName);
  };

  const handleDisconnect = () => {
    disconnectFromServer();
  };

  const handleLeaveRoom = () => {
    leaveRoom();
  };

  const handleToggleTunnel = () => {
    if (tunnelStatus === 'open') closeTunnel();
    else if (tunnelStatus === 'closed' || tunnelStatus === 'error') openTunnel();
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
  };

  const randomizeName = () => {
    const names = ['Adventurer', 'Hero', 'Warrior', 'Mage', 'Rogue', 'Cleric', 'Paladin', 'Ranger', 'Bard', 'Druid', 'Monk', 'Sorcerer', 'Warlock', 'Wizard'];
    const newName = `${names[Math.floor(Math.random() * names.length)]}${Math.floor(Math.random() * 1000)}`;
    setPlayerName(newName);
    // Update name on server if already connected
    if (connected) {
      networkManager.updatePlayerName(newName);
    }
  };

  const getPingColor = (latency) => {
    if (latency == null) return '#888';
    if (latency < 100) return '#4CAF50';
    if (latency < 200) return '#FFC107';
    return '#f44336';
  };

  // --- Styles ---
  const sectionStyle = {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '10px',
    padding: '15px',
    marginBottom: '12px',
    border: '1px solid rgba(255,255,255,0.08)'
  };

  const labelStyle = {
    fontSize: '0.8em',
    color: '#999',
    marginBottom: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #444',
    background: 'rgba(0,0,0,0.4)',
    color: 'white',
    fontSize: '0.95em',
    boxSizing: 'border-box'
  };

  const btnPrimary = {
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    background: '#4A90E2',
    color: 'white',
    cursor: 'pointer',
    fontSize: '0.95em',
    fontWeight: 'bold',
    width: '100%'
  };

  const btnDanger = {
    ...btnPrimary,
    background: '#e74c3c'
  };

  const btnSecondary = {
    ...btnPrimary,
    background: 'rgba(255,255,255,0.1)',
    fontWeight: 'normal'
  };

  const btnSmall = {
    padding: '4px 10px',
    borderRadius: '4px',
    border: '1px solid #555',
    background: 'rgba(255,255,255,0.08)',
    color: '#ccc',
    cursor: 'pointer',
    fontSize: '0.8em'
  };

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="network-menu">
      <div className="network-menu-header">
        <h2>🌐 Network</h2>
        <button onClick={onBack} style={btnSmall}>← Back</button>
      </div>

      <div className="network-menu-content" style={{ padding: '10px 0' }}>

        {/* ========== SECTION 1: IDENTITY (always visible) ========== */}
        <div style={sectionStyle}>
          <div style={labelStyle}>Your Name</div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              value={playerName}
              onChange={(e) => {
                const newName = e.target.value;
                setPlayerName(newName);
                // Update name on server if already connected
                if (connected && newName.trim()) {
                  networkManager.updatePlayerName(newName.trim());
                }
              }}
              placeholder="Enter your name"
              style={{ ...inputStyle, flex: 1 }}
            />
            <button onClick={randomizeName} style={btnSmall} title="Random name">🎲</button>
          </div>
        </div>

        {/* ========== SECTION 2: CONNECTION (when disconnected) ========== */}
        {!connected && !connecting && (
          <div style={sectionStyle}>
            <div style={labelStyle}>Connect</div>

            {/* Quick Connect */}
            <button
              onClick={handleQuickConnect}
              style={{ ...btnPrimary, marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              🏠 Quick Connect (Local Server)
            </button>

            {/* Advanced toggle */}
            <div
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                cursor: 'pointer',
                fontSize: '0.85em',
                color: '#888',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                userSelect: 'none'
              }}
            >
              <span style={{ transform: showAdvanced ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s', display: 'inline-block' }}>▶</span>
              Custom Server URL
            </div>

            {showAdvanced && (
              <div style={{ marginTop: '8px' }}>
                <input
                  type="text"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="ws://192.168.1.x:8080 or wss://abc.trycloudflare.com"
                  style={{ ...inputStyle, marginBottom: '8px' }}
                />
                <button onClick={handleCustomConnect} style={{ ...btnSecondary, width: '100%' }}>
                  Connect to Custom URL
                </button>
              </div>
            )}

            {connectionError && (
              <div style={{
                marginTop: '10px', padding: '8px 12px', background: 'rgba(244,67,54,0.1)',
                border: '1px solid rgba(244,67,54,0.3)', borderRadius: '6px', color: '#f44336', fontSize: '0.85em'
              }}>
                ⚠️ {connectionError}
              </div>
            )}
          </div>
        )}

        {/* Connecting spinner */}
        {connecting && (
          <div style={{ ...sectionStyle, textAlign: 'center', padding: '30px' }}>
            <div className="spinner" style={{ margin: '0 auto 10px' }}></div>
            <p style={{ margin: 0, color: '#aaa' }}>Connecting...</p>
          </div>
        )}

        {/* ========== SECTION 3: LOBBY (connected, not in room) ========== */}
        {connected && !currentRoom && (
          <>
            {/* Connection status bar */}
            <div style={{
              ...sectionStyle,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 15px', background: 'rgba(76,175,80,0.08)', border: '1px solid rgba(76,175,80,0.2)'
            }}>
              <span style={{ color: '#4CAF50', fontSize: '0.9em' }}>
                ✅ Connected
              </span>
              <button onClick={handleDisconnect} style={{ ...btnSmall, color: '#e74c3c', borderColor: '#e74c3c' }}>
                Disconnect
              </button>
            </div>

            {/* Online Mode */}
            <div style={{
              ...sectionStyle,
              border: `1px solid ${tunnelStatus === 'open' ? 'rgba(76,175,80,0.4)' : tunnelStatus === 'error' ? 'rgba(244,67,54,0.4)' : 'rgba(255,255,255,0.08)'}`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '0.95em' }}>🌐 Online Mode</span>
                  <span style={{
                    marginLeft: '8px', fontSize: '0.7em', padding: '2px 8px', borderRadius: '10px',
                    background: tunnelStatus === 'open' ? 'rgba(76,175,80,0.2)' : 'rgba(100,100,100,0.2)',
                    color: tunnelStatus === 'open' ? '#4CAF50' : tunnelStatus === 'opening' ? '#FFC107' : tunnelStatus === 'error' ? '#f44336' : '#888'
                  }}>
                    {tunnelStatus === 'open' ? 'ONLINE' : tunnelStatus === 'opening' ? 'STARTING...' : tunnelStatus === 'error' ? 'ERROR' : 'OFF'}
                  </span>
                </div>
                <button
                  onClick={handleToggleTunnel}
                  disabled={tunnelStatus === 'opening'}
                  style={{
                    ...btnSmall,
                    color: tunnelStatus === 'open' ? '#e74c3c' : '#4CAF50',
                    borderColor: tunnelStatus === 'open' ? '#e74c3c' : '#4CAF50'
                  }}
                >
                  {tunnelStatus === 'open' ? 'Stop' : tunnelStatus === 'opening' ? '...' : 'Start'}
                </button>
              </div>

              {tunnelStatus === 'opening' && (
                <div style={{ textAlign: 'center', padding: '10px 0 5px' }}>
                  <div className="spinner" style={{ margin: '0 auto 6px', width: '20px', height: '20px' }}></div>
                  <p style={{ margin: 0, fontSize: '0.8em', color: '#FFC107' }}>Setting up tunnel...</p>
                </div>
              )}

              {tunnelStatus === 'open' && tunnelUrl && (
                <div style={{ marginTop: '10px' }}>
                  <div style={{ fontSize: '0.8em', color: '#aaa', marginBottom: '4px' }}>
                    Share this link with remote players:
                  </div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    background: 'rgba(0,0,0,0.3)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(76,175,80,0.3)'
                  }}>
                    <code style={{ flex: 1, fontSize: '0.85em', color: '#4CAF50', wordBreak: 'break-all', userSelect: 'all' }}>
                      {tunnelUrl}
                    </code>
                    <button onClick={() => copyToClipboard(tunnelUrl, 'URL')} style={btnSmall}>📋</button>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.7em', color: '#666' }}>
                    Players open this in their browser to join automatically.
                  </p>
                </div>
              )}

              {tunnelError && (
                <div style={{ marginTop: '8px', padding: '6px 10px', background: 'rgba(244,67,54,0.1)', borderRadius: '4px', color: '#f44336', fontSize: '0.8em' }}>
                  ⚠️ {tunnelError}
                </div>
              )}

              {tunnelStatus === 'closed' && (
                <p style={{ margin: '6px 0 0', fontSize: '0.75em', color: '#666' }}>
                  Enable to let players connect over the internet.
                </p>
              )}
            </div>

            {/* Player List */}
            <div style={sectionStyle}>
              <div style={{ ...labelStyle, marginBottom: '8px' }}>
                Players in Lobby ({serverPlayers.length})
              </div>
              {serverPlayers.length === 0 ? (
                <p style={{ color: '#666', fontStyle: 'italic', margin: 0, fontSize: '0.85em' }}>Waiting for players...</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {serverPlayers.map(p => (
                    <div key={p.id} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '6px 10px', borderRadius: '6px',
                      background: p.id === playerId ? 'rgba(76,175,80,0.08)' : 'rgba(0,0,0,0.2)'
                    }}>
                      <span style={{
                        color: p.id === playerId ? '#4CAF50' : 'white',
                        fontSize: '0.9em', fontWeight: p.id === playerId ? 'bold' : 'normal'
                      }}>
                        {p.name || 'Unknown'}
                        {p.id === playerId && <span style={{ fontSize: '0.75em', opacity: 0.7 }}> (you)</span>}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {!p.roomCode ? (
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <button
                              onClick={() => changeLobbyRole(p.id, 'player')}
                              style={{
                                ...btnSmall,
                                fontSize: '0.7em',
                                padding: '2px 6px',
                                background: p.lobbyRole === 'player' ? 'rgba(76,175,80,0.3)' : 'transparent',
                                color: p.lobbyRole === 'player' ? '#4CAF50' : '#888',
                                borderColor: p.lobbyRole === 'player' ? '#4CAF50' : '#555'
                              }}
                            >Player</button>
                            <button
                              onClick={() => changeLobbyRole(p.id, 'gamemaster')}
                              style={{
                                ...btnSmall,
                                fontSize: '0.7em',
                                padding: '2px 6px',
                                background: p.lobbyRole === 'gamemaster' ? 'rgba(255,193,7,0.3)' : 'transparent',
                                color: p.lobbyRole === 'gamemaster' ? '#FFC107' : '#888',
                                borderColor: p.lobbyRole === 'gamemaster' ? '#FFC107' : '#555'
                              }}
                            >GM</button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.7em', color: '#ffaa00', padding: '2px 6px', background: 'rgba(255,170,0,0.1)', borderRadius: '4px' }}>In Game</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Start Game */}
            <button
              onClick={startGlobalSession}
              style={{ ...btnPrimary, background: '#27ae60', fontSize: '1.05em', padding: '12px 20px' }}
            >
              ▶ Start Game
            </button>
          </>
        )}

        {/* ========== SECTION 4: IN GAME (in a room) ========== */}
        {connected && currentRoom && (
          <>
            {/* Room header */}
            <div style={{
              ...sectionStyle,
              background: 'rgba(74,144,226,0.08)', border: '1px solid rgba(74,144,226,0.2)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '1em', fontWeight: 'bold' }}>🎮 Room: {currentRoom}</span>
                  <div style={{ fontSize: '0.8em', color: '#aaa', marginTop: '2px' }}>
                    Role: <span style={{ color: currentRole === 'gamemaster' ? '#FFC107' : '#4CAF50', fontWeight: 'bold' }}>
                      {currentRole?.toUpperCase()}
                    </span>
                    {isHost && <span style={{ marginLeft: '8px', color: '#4A90E2' }}>👑 Host</span>}
                  </div>
                </div>
                <button onClick={() => copyToClipboard(currentRoom, 'Room code')} style={btnSmall}>
                  📋 Code
                </button>
              </div>

              {/* Online URL in room */}
              {tunnelStatus === 'open' && tunnelUrl && (
                <div style={{
                  marginTop: '10px', padding: '6px 10px', background: 'rgba(76,175,80,0.08)',
                  borderRadius: '6px', border: '1px solid rgba(76,175,80,0.2)',
                  display: 'flex', alignItems: 'center', gap: '6px'
                }}>
                  <span style={{ color: '#4CAF50', fontSize: '0.8em' }}>🌐</span>
                  <code style={{ flex: 1, fontSize: '0.75em', color: '#4CAF50', wordBreak: 'break-all', userSelect: 'all' }}>
                    {tunnelUrl}
                  </code>
                  <button onClick={() => copyToClipboard(tunnelUrl, 'URL')} style={{ ...btnSmall, fontSize: '0.7em' }}>📋</button>
                </div>
              )}
            </div>

            {/* Players in room */}
            <div style={sectionStyle}>
              <div style={{ ...labelStyle, marginBottom: '8px' }}>
                Players ({players.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {players.map(player => (
                  <div key={player.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '6px 10px', borderRadius: '6px',
                    background: player.id === playerId ? 'rgba(76,175,80,0.08)' : 'rgba(0,0,0,0.2)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        fontSize: '0.9em',
                        color: player.id === playerId ? '#4CAF50' : 'white',
                        fontWeight: player.id === playerId ? 'bold' : 'normal'
                      }}>
                        {player.name}
                      </span>
                      <span style={{
                        fontSize: '0.7em',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        background: player.role === 'gamemaster' ? 'rgba(255,193,7,0.2)' : 'rgba(76,175,80,0.2)',
                        color: player.role === 'gamemaster' ? '#FFC107' : '#4CAF50'
                      }}>
                        {player.role === 'gamemaster' ? 'GM' : player.role === 'observer' ? 'OBS' : 'Player'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.75em', color: getPingColor(player.latency) }}>
                        {player.latency != null ? `${player.latency}ms` : '--'}
                      </span>
                      {(isHost || player.id === playerId) && (
                        <div style={{ display: 'flex', gap: '2px' }}>
                          {['observer', 'player', 'gamemaster'].map(role => (
                            <button
                              key={role}
                              onClick={() => changeRole(player.id, role)}
                              disabled={!isHost && player.id !== playerId}
                              style={{
                                ...btnSmall,
                                fontSize: '0.65em',
                                padding: '1px 5px',
                                background: player.role === role ? 'rgba(74,144,226,0.3)' : 'transparent',
                                color: player.role === role ? '#4A90E2' : '#666',
                                borderColor: player.role === role ? '#4A90E2' : '#444',
                                opacity: (!isHost && player.id !== playerId) ? 0.4 : 1
                              }}
                            >
                              {role === 'gamemaster' ? 'GM' : role === 'observer' ? 'Obs' : 'Play'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Leave */}
            <button onClick={handleLeaveRoom} style={{ ...btnDanger, marginBottom: '8px' }}>
              Leave Room
            </button>
          </>
        )}

      </div>
    </div>
  );
};

export default NetworkMenu;