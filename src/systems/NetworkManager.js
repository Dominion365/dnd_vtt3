/**
 * NetworkManager - Handles WebSocket connections and communication
 * Manages connection lifecycle, message routing, and state synchronization
 */

class NetworkManager {
  constructor() {
    this.ws = null;
    this.playerId = null;
    this.roomCode = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 2000; // 2 seconds
    this.heartbeatInterval = null;
    this.messageQueue = [];
    this.isConnected = false;
    this.dispatch = null; // Redux dispatch function
    this.callbacks = new Map(); // For one-time callbacks
  }

  /**
   * Initialize with dispatch function
   */
  init(dispatch) {
    this.dispatch = dispatch;
  }

  /**
   * Connect to WebSocket server
   */
  connect(serverUrl, playerName) {
    if (this.isConnected) {
      console.log('[NetworkManager] Already connected');
      return;
    }

    // Guard: dispatch must be initialized first
    if (!this.dispatch || typeof this.dispatch !== 'function') {
      console.warn('[NetworkManager] Not initialized yet, retrying in 200ms...');
      setTimeout(() => this.connect(serverUrl, playerName), 200);
      return;
    }

    this.serverUrl = serverUrl;
    this.playerName = playerName;

    try {
      // For localtunnel connections, set bypass cookie and use proper URL
      let wsUrl = serverUrl;
      if (serverUrl.includes('.loca.lt')) {
        // Set bypass cookie before connecting
        document.cookie = 'bypass-tunnel-reminder=DnD-VTT; path=/; SameSite=Lax';
        // Add bypass query param 
        const separator = serverUrl.includes('?') ? '&' : '?';
        wsUrl = `${serverUrl}${separator}bypass-tunnel-reminder=true`;
      }
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => this.handleOpen();
      this.ws.onmessage = (event) => this.handleMessage(event);
      this.ws.onclose = (event) => this.handleClose(event);
      this.ws.onerror = (error) => this.handleError(error);

      this.dispatch({ type: 'NETWORK_CONNECTING' });
    } catch (error) {
      console.error('[NetworkManager] Connection error:', error);
      this.dispatch({
        type: 'NETWORK_ERROR',
        payload: { message: error.message }
      });
    }
  }

  /**
   * Handle connection open
   */
  handleOpen() {
    console.log('[NetworkManager] Connected to server');
    this.isConnected = true;
    this.reconnectAttempts = 0;

    // Start heartbeat
    this.startHeartbeat();

    // Send identify message
    this.send({
      type: 'IDENTIFY',
      payload: { playerName: this.playerName }
    });

    // Process any queued messages
    this.processQueue();
  }

  /**
   * Handle incoming messages
   */
  handleMessage(event) {
    try {
      const message = JSON.parse(event.data);
      // Only log non-routine messages
      if (!['PONG', 'SERVER_PLAYERS', 'TUNNEL_STATUS', 'PLAYER_LATENCY_UPDATE', 'TOKEN_DRAGGING', 'TOKEN_DRAG_END'].includes(message.type)) {
        console.log('[NetworkManager] Received:', message.type);
      }

      // Handle connection message
      if (message.type === 'CONNECTED') {
        this.playerId = message.payload.playerId;
        this.dispatch({
          type: 'NETWORK_CONNECTED',
          payload: { playerId: this.playerId }
        });
        return;
      }

      // Handle PING
      if (message.type === 'PING') {
        this.dispatch({ type: 'PING_RECEIVED' });
        return;
      }

      // Handle PONG
      if (message.type === 'PONG') {
        if (message.payload && message.payload.timestamp) {
          const latency = Math.round((Date.now() - message.payload.timestamp) / 2);
          this.send({
            type: 'LATENCY_UPDATE',
            payload: { latency }
          });
        }
        return;
      }

      // Handle errors
      if (message.type === 'ERROR') {
        console.error('[NetworkManager] Server error:', message.payload.message);
        this.dispatch({
          type: 'NETWORK_ERROR',
          payload: { message: message.payload.message }
        });
        return;
      }

      // Route to appropriate handler
      this.routeMessage(message);

    } catch (error) {
      console.error('[NetworkManager] Message parse error:', error);
    }
  }

  /**
   * Route messages to appropriate handlers
   */
  routeMessage(message) {
    const { type, payload } = message;

    switch (type) {
      case 'ROOM_CREATED':
        this.dispatch({ type: 'ROOM_CREATED', payload });
        break;

      case 'ROOM_JOINED':
        this.dispatch({ type: 'ROOM_JOINED', payload });
        break;

      case 'SERVER_PLAYERS':
        this.dispatch({ type: 'SERVER_PLAYERS', payload });
        break;

      case 'PLAYER_JOINED':
        this.dispatch({ type: 'PLAYER_JOINED', payload });
        break;

      case 'PLAYER_LEFT':
        this.dispatch({ type: 'PLAYER_LEFT', payload });
        break;

      case 'HOST_CHANGED':
        this.dispatch({ type: 'HOST_CHANGED', payload });
        break;

      case 'ROLE_CHANGED':
        this.dispatch({ type: 'ROLE_CHANGED', payload });
        break;

      case 'YOUR_ROLE_UPDATED':
        this.dispatch({ type: 'YOUR_ROLE_UPDATED', payload });
        break;

      case 'TOKEN_MOVED':
        this.dispatch({ type: 'REMOTE_TOKEN_MOVE', payload });
        break;

      case 'PLAYER_NAME_CHANGED':
        this.dispatch({ type: 'PLAYER_NAME_CHANGED', payload });
        break;

      case 'TOKEN_DRAGGING':
        this.dispatch({ type: 'REMOTE_TOKEN_DRAGGING', payload });
        break;

      case 'TOKEN_DRAG_END':
        this.dispatch({ type: 'REMOTE_TOKEN_DRAG_END', payload });
        break;

      case 'TOKEN_SPAWNED':
        this.dispatch({ type: 'REMOTE_TOKEN_SPAWN', payload });
        break;

      case 'MONSTER_SPAWNED':
        this.dispatch({ type: 'REMOTE_MONSTER_SPAWN', payload });
        break;

      case 'HEALTH_UPDATED':
        this.dispatch({ type: 'REMOTE_HEALTH_UPDATE', payload });
        break;

      case 'COMBAT_STARTED':
        this.dispatch({ type: 'REMOTE_COMBAT_START', payload });
        break;

      case 'DICE_ROLL':
        this.dispatch({ type: 'REMOTE_DICE_ROLL', payload });
        break;

      case 'CHAT_MESSAGE':
        this.dispatch({ type: 'REMOTE_CHAT_MESSAGE', payload });
        break;

      case 'MAP_REVEALED':
        this.dispatch({ type: 'REMOTE_MAP_REVEAL', payload });
        break;

      case 'COMBATANT_ADDED':
        this.dispatch({ type: 'REMOTE_COMBATANT_ADDED', payload });
        break;

      case 'COMBATANT_REMOVED':
        this.dispatch({ type: 'REMOTE_COMBATANT_REMOVED', payload });
        break;

      case 'INITIATIVE_UPDATED':
        this.dispatch({ type: 'REMOTE_INITIATIVE_UPDATED', payload });
        break;

      case 'TURN_ADVANCED':
        this.dispatch({ type: 'REMOTE_TURN_ADVANCED', payload });
        break;

      case 'COMBAT_ENDED':
        this.dispatch({ type: 'REMOTE_COMBAT_ENDED', payload });
        break;

      case 'REMOTE_SCENE_ACTIVATED':
        this.dispatch({ type: 'REMOTE_SCENE_ACTIVATED', payload });
        break;

      case 'PLAYER_LATENCY_UPDATE':
        this.dispatch({ type: 'PLAYER_LATENCY_UPDATE', payload });
        break;

      case 'UPDATE_GRID_CONFIG':
        if (this.dispatch) {
          this.dispatch({ type: 'UPDATE_GRID_CONFIGURATION', payload });
        }
        break;

      case 'SYNC_GRID_SETTINGS':
        if (this.dispatch) {
          this.dispatch({ type: 'UPDATE_SETTINGS', payload });
        }
        break;

      case 'REQUEST_GAME_STATE':
        // Server is asking us (the host) to send full game state
        if (this.dispatch) {
          this.dispatch({ type: 'REQUEST_GAME_STATE_FOR_SYNC', payload });
        }
        break;

      case 'FULL_GAME_STATE':
        // Received full game state from host - apply it
        if (this.dispatch) {
          this.dispatch({ type: 'SYNC_NETWORK_GAME_STATE', payload });
        }
        break;

      case 'HOST_SETTINGS_UPDATE':
        // Host changed settings that we must follow
        if (this.dispatch) {
          this.dispatch({ type: 'APPLY_HOST_SETTINGS', payload });
        }
        break;

      case 'GAME_STATE_UPDATE':
        // Handle game state updates
        if (payload.state) {
          Object.keys(payload.state).forEach(key => {
            // Dispatch individual updates based on state type
            // This is a simplified approach
            this.dispatch({
              type: 'UPDATE_GAME_STATE',
              payload: { [key]: payload.state[key] }
            });
          });
        }
        break;

      case 'TUNNEL_STATUS':
      case 'TUNNEL_OPENED':
      case 'TUNNEL_CLOSED':
      case 'TUNNEL_ERROR':
        this.dispatch({ type: 'TUNNEL_STATUS_UPDATE', payload });
        break;

      case 'IMAGE_SHOWN_TO_PLAYERS':
        this.dispatch({
          type: 'SHOW_SHARED_IMAGE',
          payload: {
            url: payload.imageUrl,
            id: payload.imageId,
            fullscreen: true,
            shared: true,
            name: payload.name || null
          }
        });
        break;

      case 'IMAGE_HIDDEN_FROM_PLAYERS':
        this.dispatch({ type: 'HIDE_SHARED_IMAGE_BY_GM', payload });
        break;

      default:
        console.warn('[NetworkManager] Unknown message type:', type);
    }

    // Check for callbacks
    if (this.callbacks.has(type)) {
      const callback = this.callbacks.get(type);
      callback(payload);
      this.callbacks.delete(type);
    }
  }

  /**
   * Handle connection close
   */
  handleClose(event) {
    console.log('[NetworkManager] Connection closed:', event.code, event.reason);
    this.isConnected = false;

    // Stop heartbeat
    this.stopHeartbeat();

    // Update state
    this.dispatch({
      type: 'NETWORK_DISCONNECTED',
      payload: { reason: event.reason || 'Connection lost' }
    });

    // Attempt reconnection if not intentional
    if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.attemptReconnect();
    }
  }

  /**
   * Handle connection errors
   */
  handleError(error) {
    console.error('[NetworkManager] WebSocket error:', error);
    this.dispatch({
      type: 'NETWORK_ERROR',
      payload: { message: 'Connection error' }
    });
  }

  /**
   * Send message to server
   */
  send(message) {
    if (!this.isConnected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('[NetworkManager] Not connected, queuing message:', message.type);
      this.messageQueue.push(message);
      return;
    }

    try {
      this.ws.send(JSON.stringify(message));
      // Only log non-routine messages
      if (!['PING', 'LATENCY_UPDATE', 'TOKEN_DRAGGING', 'TOKEN_DRAG_END'].includes(message.type)) {
        console.log('[NetworkManager] Sent:', message.type);
      }
    } catch (error) {
      console.error('[NetworkManager] Send error:', error);
      this.messageQueue.push(message);
    }
  }

  /**
   * Process queued messages
   */
  processQueue() {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.send(message);
    }
  }

  /**
   * Host a new room
   */
  hostRoom(playerName, password = null) {
    this.send({
      type: 'HOST_ROOM',
      payload: {
        playerName,
        password
      }
    });
  }

  /**
   * Join an existing room
   */
  joinRoom(roomCode, playerName, role = 'player', password = null) {
    this.roomCode = roomCode;
    this.send({
      type: 'JOIN_ROOM',
      payload: {
        roomCode,
        playerName,
        role,
        password
      }
    });
  }

  /**
   * Leave current room
   */
  leaveRoom() {
    this.send({ type: 'LEAVE_ROOM' });
    this.roomCode = null;
  }

  /**
   * Change role of a player in a room
   */
  changeRole(targetPlayerId, newRole) {
    this.send({
      type: 'CHANGE_ROLE',
      payload: {
        targetPlayerId,
        newRole
      }
    });
  }

  /**
   * Change role of a player in the lobby
   */
  changeLobbyRole(targetPlayerId, newRole) {
    this.send({
      type: 'CHANGE_LOBBY_ROLE',
      payload: {
        targetPlayerId,
        newRole
      }
    });
  }

  /**
   * Start a global session with all lobby players
   */
  startGlobalSession() {
    this.send({ type: 'START_GLOBAL_SESSION' });
  }

  /**
   * Broadcast token movement
   */
  moveToken(tokenId, gridX, gridY) {
    // Clear any pending drag throttle when finalizing move
    this._lastDragSendTime = 0;
    this.send({
      type: 'MOVE_TOKEN',
      payload: {
        tokenId,
        gridX,
        gridY,
        movedBy: this.playerId
      }
    });
    // Also send drag end to clear remote ghost
    this.send({
      type: 'TOKEN_DRAG_END',
      payload: {
        tokenId,
        movedBy: this.playerId
      }
    });
  }

  /**
   * Broadcast token drag position (throttled to ~100ms)
   * Sends intermediate positions during drag for real-time preview on other clients
   */
  dragToken(tokenId, gridX, gridY) {
    const now = Date.now();
    if (!this._lastDragSendTime) this._lastDragSendTime = 0;
    
    // Throttle to 100ms between sends
    if (now - this._lastDragSendTime < 100) return;
    this._lastDragSendTime = now;

    this.send({
      type: 'TOKEN_DRAGGING',
      payload: {
        tokenId,
        gridX,
        gridY,
        movedBy: this.playerId
      }
    });
  }

  /**
   * Broadcast token spawn (player or monster)
   */
  spawnToken(tokenData, gridX, gridY) {
    this.send({
      type: 'TOKEN_SPAWNED',
      payload: {
        tokenData,
        gridX,
        gridY
      }
    });
  }

  /**
   * Broadcast monster spawn (legacy)
   */
  spawnMonster(monsterData, gridX, gridY) {
    this.send({
      type: 'MONSTER_SPAWNED',
      payload: {
        monsterData,
        gridX,
        gridY
      }
    });
  }

  /**
   * Broadcast health update
   */
  updateHealth(entityId, hp, maxHp) {
    this.send({
      type: 'UPDATE_HEALTH',
      payload: {
        entityId,
        hp,
        maxHp
      }
    });
  }

  /**
   * Broadcast combat start
   */
  startCombat(turnOrder) {
    this.send({
      type: 'START_COMBAT',
      payload: {
        turnOrder
      }
    });
  }

  /**
   * Broadcast combat end
   */
  endCombat() {
    this.send({
      type: 'COMBAT_ENDED',
      payload: {}
    });
  }

  /**
   * Broadcast combatant added to tracker
   */
  addCombatant(combatant) {
    this.send({
      type: 'COMBATANT_ADDED',
      payload: {
        combatant
      }
    });
  }

  /**
   * Broadcast combatant removed from tracker
   */
  removeCombatant(id) {
    this.send({
      type: 'COMBATANT_REMOVED',
      payload: {
        id
      }
    });
  }

  /**
   * Broadcast initiative update
   */
  updateInitiative(id, initiative) {
    this.send({
      type: 'INITIATIVE_UPDATED',
      payload: {
        id,
        initiative
      }
    });
  }

  /**
   * Broadcast turn advanced
   */
  nextTurn(currentTurn, round) {
    this.send({
      type: 'TURN_ADVANCED',
      payload: {
        currentTurn,
        round
      }
    });
  }

  /**
   * Broadcast dice roll
   */
  diceRoll(notation, result, type) {
    this.send({
      type: 'DICE_ROLL',
      payload: {
        notation,
        result,
        type
      }
    });
  }

  /**
   * Broadcast chat message
   */
  chatMessage(message) {
    this.send({
      type: 'CHAT_MESSAGE',
      payload: {
        message
      }
    });
  }

  /**
   * Reveal map (GM only)
   */
  revealMap(area = 'all') {
    this.send({
      type: 'REVEAL_MAP',
      payload: {
        area
      }
    });
  }

  /**
   * Update game state
   */
  updateGameState(state) {
    this.send({
      type: 'GAME_STATE_UPDATE',
      payload: {
        state
      }
    });
  }

  /**
   * Send full game state to server for relay to other players
   */
  sendFullGameState(gameState) {
    this.send({
      type: 'FULL_GAME_STATE',
      payload: gameState
    });
  }

  /**
   * Broadcast host settings update to all clients
   */
  sendHostSettings(settings) {
    this.send({
      type: 'HOST_SETTINGS_UPDATE',
      payload: settings
    });
  }

  /**
   * Build an http(s):// origin from the current ws(s):// serverUrl so that
   * HTTP endpoints on the same server (e.g. /api/upload-map) can be reached.
   * Returns null if the URL is not yet set.
   */
  getHttpOrigin() {
    const wsUrl = this.serverUrl;
    if (!wsUrl) return null;
    try {
      const u = new URL(wsUrl);
      const httpProtocol = u.protocol === 'wss:' ? 'https:' : 'http:';
      return `${httpProtocol}//${u.host}`;
    } catch (err) {
      return null;
    }
  }

  /**
   * Upload a map image (as a data URL) to the server and return the
   * shareable URL path. Requires an active room + GM role on the server.
   */
  async uploadMap(filename, dataUrl) {
    const origin = this.getHttpOrigin();
    if (!origin) throw new Error('Not connected to a server');
    if (!this.roomCode || !this.playerId) {
      throw new Error('Must be in a room to upload maps');
    }
    const response = await fetch(`${origin}/api/upload-map`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename,
        dataUrl,
        roomCode: this.roomCode,
        playerId: this.playerId
      })
    });
    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch (e) { json = { error: text }; }
    if (!response.ok) {
      throw new Error(json.error || `upload failed (${response.status})`);
    }
    return json;
  }

  /**
   * Broadcast activate scene (GM only)
   */
  activateScene(scene) {
    this.send({
      type: 'ACTIVATE_SCENE',
      payload: {
        scene
      }
    });
  }

  /**
   * Start heartbeat to keep connection alive
   */
  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.send({
          type: 'PING',
          payload: { timestamp: Date.now() }
        });
      }
    }, 10000); // Every 10 seconds
  }

  /**
   * Stop heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Attempt to reconnect
   */
  attemptReconnect() {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts;

    console.log(`[NetworkManager] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      if (!this.isConnected && this.serverUrl && this.playerName) {
        this.connect(this.serverUrl, this.playerName);
      }
    }, delay);
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'User initiated disconnect');
    }
    this.stopHeartbeat();
    this.isConnected = false;
    this.reconnectAttempts = 0;
  }

  /**
   * Request the server to open an online tunnel
   */
  openTunnel() {
    this.send({ type: 'OPEN_TUNNEL', payload: {} });
  }

  /**
   * Request the server to close the online tunnel
   */
  closeTunnel() {
    this.send({ type: 'CLOSE_TUNNEL', payload: {} });
  }

  /**
   * Request tunnel status from server
   */
  getTunnelStatus() {
    this.send({ type: 'GET_TUNNEL_STATUS', payload: {} });
  }

  /**
   * Update player name on the server (re-identify)
   */
  updatePlayerName(playerName) {
    this.playerName = playerName;
    if (this.isConnected) {
      this.send({
        type: 'IDENTIFY',
        payload: { playerName }
      });
    }
  }

  /**
   * Register a one-time callback for a message type
   */
  on(messageType, callback) {
    this.callbacks.set(messageType, callback);
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      playerId: this.playerId,
      roomCode: this.roomCode,
      reconnectAttempts: this.reconnectAttempts
    };
  }
}

// Export singleton instance
const networkManager = new NetworkManager();
export default networkManager;
