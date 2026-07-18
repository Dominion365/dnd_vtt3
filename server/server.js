/**
 * D&D VTT WebSocket Server
 * Features:
 * - Role-based access control (Observer/Player/Gamemaster)
 * - Room management with random codes and passwords
 * - Persistent rooms (cleanup after inactivity)
 * - Role switching during session
 * - State synchronization
 * - Online mode via localtunnel (internet-accessible)
 */

const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

// Static file serving configuration
const STATIC_DIR = path.join(__dirname, '..', 'dist');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const UPLOADS_SUBDIR = path.join('assets', 'uploads');
const UPLOADS_DIST_DIR = path.join(STATIC_DIR, UPLOADS_SUBDIR);
const UPLOADS_PUBLIC_DIR = path.join(PUBLIC_DIR, UPLOADS_SUBDIR);
const MAX_UPLOAD_BYTES = 150 * 1024 * 1024; // 150MB
const ALLOWED_UPLOAD_MIMES = new Set([
  'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'
]);
const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm',
  '.map': 'application/json'
};

// Server configuration
const DEFAULT_PORT = 8080;
const ROOM_TIMEOUT = 30 * 60 * 1000; // 30 minutes inactivity cleanup
const HEARTBEAT_INTERVAL = 30000; // 30 seconds

// Game rooms storage
const rooms = new Map();
const connectedPlayers = new Map(); // playerId -> { ws, name, roomCode }

// Tunnel state
let tunnelInstance = null;
let tunnelUrl = null;
let tunnelStatus = 'closed'; // 'closed', 'opening', 'open', 'error'
let tunnelError = null;

// Role definitions with permissions
const ROLES = {
  OBSERVER: 'observer',
  PLAYER: 'player',
  GAMEMASTER: 'gamemaster'
};

const PERMISSIONS = {
  [ROLES.OBSERVER]: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canMoveTokens: false,
    canSpawnMonsters: false,
    canControlCombat: false,
    canSeeExactHP: false,
    canOverrideFog: false
  },
  [ROLES.PLAYER]: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canMoveTokens: true,
    canSpawnMonsters: false,
    canControlCombat: false,
    canSeeExactHP: false,
    canOverrideFog: false
  },
  [ROLES.GAMEMASTER]: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canMoveTokens: true,
    canSpawnMonsters: true,
    canControlCombat: true,
    canSeeExactHP: true,
    canOverrideFog: true
  }
};

class GameRoom {
  constructor(roomCode, hostId, hostName, password = null) {
    this.roomCode = roomCode;
    this.hostId = hostId;
    this.password = password;
    this.players = new Map(); // playerId -> { ws, name, role, lastSeen }
    this.gameState = {}; // Shared game state
    this.lastActivity = Date.now();
    this.createdAt = Date.now();
  }

  addPlayer(playerId, ws, name, role = ROLES.PLAYER) {
    this.players.set(playerId, {
      ws,
      name,
      role,
      lastSeen: Date.now(),
      latency: null
    });
    this.lastActivity = Date.now();
    this.broadcast({
      type: 'PLAYER_JOINED',
      payload: {
        playerId,
        name,
        role,
        totalPlayers: this.players.size
      }
    });
  }

  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (player) {
      this.players.delete(playerId);
      this.lastActivity = Date.now();

      // If host leaves, promote next player or close room
      if (playerId === this.hostId && this.players.size > 0) {
        const nextPlayer = this.players.keys().next().value;
        this.hostId = nextPlayer;
        this.broadcast({
          type: 'HOST_CHANGED',
          payload: { newHostId: nextPlayer }
        });
      }

      this.broadcast({
        type: 'PLAYER_LEFT',
        payload: {
          playerId,
          name: player.name,
          totalPlayers: this.players.size
        }
      });

      // Close room if empty
      if (this.players.size === 0) {
        return true; // Signal to delete room
      }
    }
    return false;
  }

  changeRole(playerId, newRole) {
    const player = this.players.get(playerId);
    if (player && this.players.has(playerId)) {
      player.role = newRole;
      this.lastActivity = Date.now();

      // Notify all players
      this.broadcast({
        type: 'ROLE_CHANGED',
        payload: {
          playerId,
          name: player.name,
          newRole,
          permissions: PERMISSIONS[newRole]
        }
      });

      // Send individual state update to changed player
      const targetPlayer = this.players.get(playerId);
      if (targetPlayer) {
        this.sendToPlayer(playerId, {
          type: 'YOUR_ROLE_UPDATED',
          payload: {
            role: newRole,
            permissions: PERMISSIONS[newRole]
          }
        });
      }

      return true;
    }
    return false;
  }

  updateGameState(partialState, sourcePlayerId) {
    // Merge new state
    this.gameState = { ...this.gameState, ...partialState };
    this.lastActivity = Date.now();

    // Broadcast to all except sender (optional optimization)
    this.broadcast({
      type: 'GAME_STATE_UPDATE',
      payload: {
        state: partialState,
        source: sourcePlayerId
      }
    }, sourcePlayerId);
  }

  broadcast(message, excludePlayerId = null) {
    const data = JSON.stringify(message);
    this.players.forEach((player, playerId) => {
      if (playerId !== excludePlayerId && player.ws.readyState === WebSocket.OPEN) {
        player.ws.send(data);
      }
    });
  }

  sendToPlayer(playerId, message) {
    const player = this.players.get(playerId);
    if (player && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(JSON.stringify(message));
    }
  }

  getRoomState() {
    return {
      roomCode: this.roomCode,
      hostId: this.hostId,
      players: Array.from(this.players.entries()).map(([id, p]) => ({
        id,
        name: p.name,
        role: p.role,
        latency: p.latency
      })),
      gameState: this.gameState,
      createdAt: this.createdAt
    };
  }

  isInactive() {
    return Date.now() - this.lastActivity > ROOM_TIMEOUT;
  }
}

// Generate random room code
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Validate permissions for action
function hasPermission(role, action) {
  return PERMISSIONS[role]?.[action] || false;
}

// ==========================================
// Tunnel Management
// ==========================================

async function openTunnel(port) {
  if (tunnelInstance) {
    console.log('[Tunnel] Tunnel already open:', tunnelUrl);
    return tunnelUrl;
  }

  tunnelStatus = 'opening';
  tunnelError = null;
  broadcastTunnelStatus();

  // Try cloudflared first, then bore (no splash page), then localtunnel as final fallback
  const errors = [];

  // 1. Try Cloudflare tunnel (most reliable, no splash page)
  try {
    const result = await tryCloudflaredTunnel(port);
    return result;
  } catch (cfError) {
    errors.push({ method: 'Cloudflared', error: cfError.message });
    console.log('[Tunnel] Cloudflared failed:', cfError.message);
    if (cfError.message.includes('TLS certificate')) {
      console.log('[Tunnel] NOTE: Your ISP appears to be intercepting HTTPS traffic.');
      console.log('[Tunnel]       This prevents Cloudflare tunnels from working.');
      console.log('[Tunnel]       Try using a VPN or changing your DNS to 1.1.1.1 or 8.8.8.8.');
    }
  }

  // 2. Try bore tunnel (no splash page, direct access)
  try {
    console.log('[Tunnel] Trying bore as fallback...');
    const result = await tryBoreTunnel(port);
    return result;
  } catch (boreError) {
    errors.push({ method: 'bore', error: boreError.message });
    console.log('[Tunnel] bore failed:', boreError.message);
  }

  // 3. Try localtunnel (has splash page but usually works)
  try {
    console.log('[Tunnel] Trying localtunnel as final fallback...');
    const result = await tryLocaltunnel(port);
    return result;
  } catch (ltError) {
    errors.push({ method: 'localtunnel', error: ltError.message });
    console.log('[Tunnel] localtunnel failed:', ltError.message);
  }

  // All methods failed
  const errorSummary = errors.map(e => `${e.method}: ${e.error}`).join('. ');
  console.error('[Tunnel] All tunnel methods failed.');
  errors.forEach(e => console.error(`[Tunnel]   ${e.method}: ${e.error}`));
  tunnelStatus = 'error';
  tunnelError = errorSummary;
  tunnelInstance = null;
  tunnelUrl = null;
  broadcastTunnelStatus();
  throw new Error(errorSummary);
}

async function tryCloudflaredTunnel(port) {
  const { spawn } = require('child_process');
  let cfPkg;
  try {
    cfPkg = require('cloudflared');
  } catch (e) {
    throw new Error('cloudflared package not installed');
  }
  const binPath = cfPkg.bin || cfPkg.DEFAULT_CLOUDFLARED_BIN;

  if (!binPath) {
    throw new Error('Could not find cloudflared binary');
  }

  console.log('[Tunnel] Trying cloudflared tunnel with binary:', binPath);
  const childProcess = spawn(binPath, ['tunnel', '--url', `http://localhost:${port}`], {
    stdio: ['ignore', 'pipe', 'pipe']
  });

  // Parse the tunnel URL from cloudflared's output
  const assignedUrl = await new Promise((resolve, reject) => {
    let resolved = false;
    let allOutput = '';
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        childProcess.kill();
        reject(new Error('Tunnel URL timeout after 30s'));
      }
    }, 30000);

    const handleOutput = (data) => {
      const output = data.toString();
      allOutput += output;
      console.log('[Tunnel] cloudflared:', output.trim());

      // Check for TLS/certificate errors (ISP interception)
      if (output.includes('tls: failed to verify certificate') || output.includes('x509:')) {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          childProcess.kill();
          reject(new Error('TLS certificate verification failed - your ISP may be intercepting HTTPS traffic'));
        }
        return;
      }

      // Look for the tunnel URL in the output
      // Must match a random subdomain, NOT "api.trycloudflare.com"
      const urlMatch = output.match(/https:\/\/([a-zA-Z0-9]+-[a-zA-Z0-9]+-[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*\.trycloudflare\.com)/);
      if (urlMatch && !resolved) {
        resolved = true;
        clearTimeout(timeout);
        resolve('https://' + urlMatch[1]);
      }
    };

    childProcess.stdout.on('data', handleOutput);
    childProcess.stderr.on('data', handleOutput);

    childProcess.on('error', (err) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        reject(err);
      }
    });

    childProcess.on('exit', (code) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        // Check if there was a TLS error in accumulated output
        if (allOutput.includes('tls: failed to verify certificate') || allOutput.includes('x509:')) {
          reject(new Error('TLS certificate verification failed - your ISP may be intercepting HTTPS traffic'));
        } else {
          reject(new Error(`cloudflared exited with code ${code} before providing URL`));
        }
      }
    });
  });

  tunnelUrl = assignedUrl;
  tunnelStatus = 'open';
  tunnelInstance = {
    stop: () => { try { childProcess.kill(); } catch(e) {} },
    child: childProcess,
    type: 'cloudflared'
  };

  const wsUrl = tunnelUrl.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://');
  console.log(`[Tunnel] Online tunnel opened via Cloudflare!`);
  console.log(`[Tunnel]   URL: ${tunnelUrl}`);
  console.log(`[Tunnel]   WebSocket: ${wsUrl}`);
  console.log(`[Tunnel]   Share this URL with remote players!`);

  // Try to shorten the URL
  shortenUrl(tunnelUrl).then(short => {
    if (short) { tunnelShortUrl = short; console.log(`[Tunnel]   Short URL: ${tunnelShortUrl}`); broadcastTunnelStatus(); }
  }).catch(() => {});

  childProcess.on('exit', (code) => {
    console.log('[Tunnel] Cloudflare tunnel process exited with code:', code);
    if (tunnelStatus === 'open') {
      tunnelInstance = null;
      tunnelUrl = null;
      tunnelStatus = 'closed';
      broadcastTunnelStatus();
    }
  });

  broadcastTunnelStatus();
  return tunnelUrl;
}

// Generate a fantasy-themed subdomain for localtunnel
function generateFantasySubdomain() {
  const prefixes = [
    'dragon', 'mystic', 'arcane', 'shadow', 'crystal', 'iron', 'storm',
    'frost', 'fire', 'thunder', 'silver', 'golden', 'emerald', 'obsidian',
    'ancient', 'elder', 'dark', 'wild', 'blood', 'star', 'moon', 'sun',
    'rune', 'void', 'spectral', 'cursed', 'blessed', 'savage', 'noble'
  ];
  const suffixes = [
    'forge', 'keep', 'tavern', 'sanctum', 'citadel', 'dungeon', 'realm',
    'grove', 'tower', 'crypt', 'lair', 'throne', 'gate', 'haven',
    'hollow', 'peak', 'vale', 'den', 'altar', 'vault', 'bastion',
    'nexus', 'arena', 'guild', 'quest', 'scroll', 'blade', 'crown'
  ];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  const num = Math.floor(Math.random() * 99) + 1;
  return `${prefix}-${suffix}-${num}`;
}

async function tryLocaltunnel(port) {
  const localtunnel = require('localtunnel');
  const subdomain = generateFantasySubdomain();
  console.log('[Tunnel] Trying localtunnel with subdomain:', subdomain);

  const lt = await localtunnel({ 
    port, 
    subdomain, 
    local_host: '127.0.0.1',
    local_https: false,
    allow_invalid_cert: true 
  });
  
  tunnelUrl = lt.url;
  tunnelStatus = 'open';
  tunnelInstance = {
    stop: () => { try { lt.close(); } catch(e) {} },
    lt: lt,
    type: 'localtunnel'
  };

  const wsUrl = tunnelUrl.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://');
  console.log(`[Tunnel] Online tunnel opened via localtunnel!`);
  console.log(`[Tunnel]   URL: ${tunnelUrl}`);
  console.log(`[Tunnel]   WebSocket: ${wsUrl}`);
  console.log(`[Tunnel]   Share this URL with remote players!`);
  console.log(`[Tunnel]   NOTE: First-time visitors will see a localtunnel splash page.`);
  console.log(`[Tunnel]   BYPASS: Tell players to visit ${tunnelUrl}/tunnel-bypass for auto-bypass`);
  console.log(`[Tunnel]   PASSWORD: Players can get the password at https://loca.lt/mytunnelpassword`);

  // Try to shorten the URL
  shortenUrl(tunnelUrl).then(short => {
    if (short) { tunnelShortUrl = short; console.log(`[Tunnel]   Short URL: ${tunnelShortUrl}`); broadcastTunnelStatus(); }
  }).catch(() => {});

  lt.on('close', () => {
    console.log('[Tunnel] localtunnel closed');
    if (tunnelStatus === 'open') {
      tunnelInstance = null;
      tunnelUrl = null;
      tunnelStatus = 'closed';
      broadcastTunnelStatus();
    }
  });

  lt.on('error', (err) => {
    console.error('[Tunnel] localtunnel error:', err);
    tunnelError = err.message;
    tunnelStatus = 'error';
    broadcastTunnelStatus();
  });

  broadcastTunnelStatus();
  return tunnelUrl;
}

// Auto-download bore binary for the current platform
async function downloadBoreBinary() {
  const https = require('https');
  const { execSync } = require('child_process');
  
  const platform = process.platform; // 'win32', 'linux', 'darwin'
  const arch = process.arch; // 'x64', 'arm64'
  
  // bore v0.6.0 releases are archives (.zip for Windows, .tar.gz for Linux/Mac)
  const BORE_VERSION = '0.6.0';
  let assetName;
  
  if (platform === 'win32') {
    assetName = `bore-v${BORE_VERSION}-x86_64-pc-windows-msvc.zip`;
  } else if (platform === 'linux') {
    assetName = arch === 'arm64' 
      ? `bore-v${BORE_VERSION}-aarch64-unknown-linux-musl.tar.gz`
      : `bore-v${BORE_VERSION}-x86_64-unknown-linux-musl.tar.gz`;
  } else if (platform === 'darwin') {
    assetName = arch === 'arm64'
      ? `bore-v${BORE_VERSION}-aarch64-apple-darwin.tar.gz`
      : `bore-v${BORE_VERSION}-x86_64-apple-darwin.tar.gz`;
  } else {
    throw new Error(`Unsupported platform: ${platform}`);
  }
  
  const downloadUrl = `https://github.com/ekzhang/bore/releases/download/v${BORE_VERSION}/${assetName}`;
  const binDir = path.join(__dirname, 'bin');
  const archivePath = path.join(binDir, assetName);
  const binPath = path.join(binDir, platform === 'win32' ? 'bore.exe' : 'bore');
  
  // Create bin directory
  if (!fs.existsSync(binDir)) {
    fs.mkdirSync(binDir, { recursive: true });
  }
  
  console.log(`[Tunnel] Downloading bore v${BORE_VERSION} from GitHub...`);
  console.log(`[Tunnel]   URL: ${downloadUrl}`);
  
  // Download archive with redirect following
  await new Promise((resolve, reject) => {
    const downloadFile = (url, redirectCount = 0) => {
      if (redirectCount > 5) {
        reject(new Error('Too many redirects'));
        return;
      }
      
      const protocol = url.startsWith('https') ? https : require('http');
      protocol.get(url, { headers: { 'User-Agent': 'DND-VTT-Server' } }, (res) => {
        // Follow redirects (GitHub returns 302)
        if (res.statusCode === 301 || res.statusCode === 302) {
          downloadFile(res.headers.location, redirectCount + 1);
          return;
        }
        
        if (res.statusCode !== 200) {
          reject(new Error(`Download failed with status ${res.statusCode}`));
          return;
        }
        
        const fileStream = fs.createWriteStream(archivePath);
        res.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close();
          resolve();
        });
        fileStream.on('error', reject);
      }).on('error', reject);
    };
    
    downloadFile(downloadUrl);
  });
  
  // Extract the binary from the archive
  console.log(`[Tunnel] Extracting bore binary...`);
  try {
    if (platform === 'win32') {
      // Use PowerShell to extract .zip on Windows
      execSync(`powershell -Command "Expand-Archive -Force -Path '${archivePath}' -DestinationPath '${binDir}'"`, { stdio: 'ignore' });
    } else {
      // Use tar to extract .tar.gz on Linux/Mac
      execSync(`tar -xzf "${archivePath}" -C "${binDir}"`, { stdio: 'ignore' });
    }
    
    // Clean up the archive
    try { fs.unlinkSync(archivePath); } catch (e) {}
    
    // Make executable on Unix
    if (platform !== 'win32' && fs.existsSync(binPath)) {
      fs.chmodSync(binPath, '755');
    }
    
    if (!fs.existsSync(binPath)) {
      throw new Error(`Extraction succeeded but bore binary not found at ${binPath}`);
    }
    
    console.log(`[Tunnel] bore downloaded and extracted to ${binPath}`);
  } catch (extractErr) {
    // Clean up archive on failure
    try { fs.unlinkSync(archivePath); } catch (e) {}
    throw new Error(`Failed to extract bore: ${extractErr.message}`);
  }
  
  return binPath;
}

async function tryBoreTunnel(port) {
  const { spawn, execSync } = require('child_process');
  
  // Try to find bore binary - check local bin first, then PATH
  const localBoreBin = path.join(__dirname, 'bin', process.platform === 'win32' ? 'bore.exe' : 'bore');
  let boreBin = null;
  
  // Check local binary first
  if (fs.existsSync(localBoreBin)) {
    boreBin = localBoreBin;
    console.log('[Tunnel] Found local bore binary:', boreBin);
  } else {
    // Check if bore is in PATH
    try {
      execSync('bore --version', { stdio: 'ignore' });
      boreBin = 'bore';
      console.log('[Tunnel] Found bore in PATH');
    } catch (e) {
      // Try to auto-download bore binary
      console.log('[Tunnel] bore not found, attempting to download...');
      try {
        boreBin = await downloadBoreBinary();
      } catch (dlError) {
        throw new Error(`bore not available: ${dlError.message}. Install manually with: cargo install bore-cli (requires Rust), or download from https://github.com/ekzhang/bore/releases`);
      }
    }
  }
  
  console.log('[Tunnel] Trying bore tunnel on port', port);
  const childProcess = spawn(boreBin, ['local', String(port), '--to', 'bore.pub'], {
    stdio: ['ignore', 'pipe', 'pipe']
  });

  const assignedUrl = await new Promise((resolve, reject) => {
    let resolved = false;
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        childProcess.kill();
        reject(new Error('bore tunnel URL timeout after 15s'));
      }
    }, 15000);

    const handleOutput = (data) => {
      const output = data.toString();
      console.log('[Tunnel] bore:', output.trim());
      
      // bore outputs something like: "listening at bore.pub:XXXXX"
      const urlMatch = output.match(/listening at ([^\s]+)/i);
      if (urlMatch && !resolved) {
        resolved = true;
        clearTimeout(timeout);
        // bore gives host:port, construct HTTP URL
        const boreAddr = urlMatch[1];
        resolve(`http://${boreAddr}`);
      }
    };

    childProcess.stdout.on('data', handleOutput);
    childProcess.stderr.on('data', handleOutput);
    
    childProcess.on('error', (err) => {
      if (!resolved) { resolved = true; clearTimeout(timeout); reject(err); }
    });
    childProcess.on('exit', (code) => {
      if (!resolved) { resolved = true; clearTimeout(timeout); reject(new Error(`bore exited with code ${code}`)); }
    });
  });

  tunnelUrl = assignedUrl;
  tunnelStatus = 'open';
  tunnelInstance = {
    stop: () => { try { childProcess.kill(); } catch(e) {} },
    child: childProcess,
    type: 'bore'
  };

  console.log(`[Tunnel] Online tunnel opened via bore!`);
  console.log(`[Tunnel]   URL: ${tunnelUrl}`);
  console.log(`[Tunnel]   No splash page - direct access!`);

  childProcess.on('exit', (code) => {
    console.log('[Tunnel] bore process exited with code:', code);
    if (tunnelStatus === 'open') {
      tunnelInstance = null;
      tunnelUrl = null;
      tunnelStatus = 'closed';
      broadcastTunnelStatus();
    }
  });

  broadcastTunnelStatus();
  return tunnelUrl;
}

function closeTunnel() {
  if (tunnelInstance) {
    try {
      tunnelInstance.stop();
    } catch (e) {
      console.error('[Tunnel] Error stopping tunnel:', e);
    }
    tunnelInstance = null;
    tunnelUrl = null;
    tunnelShortUrl = null;
    tunnelStatus = 'closed';
    tunnelError = null;
    console.log('[Tunnel] Tunnel closed by request');
    broadcastTunnelStatus();
  }
}

// Shorten a URL using is.gd (free, no API key needed)
async function shortenUrl(longUrl) {
  try {
    const https = require('https');
    const encodedUrl = encodeURIComponent(longUrl);
    const apiUrl = `https://is.gd/create.php?format=simple&url=${encodedUrl}`;
    return new Promise((resolve, reject) => {
      const req = https.get(apiUrl, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200 && data.startsWith('https://')) {
            resolve(data.trim());
          } else {
            reject(new Error('URL shortener failed'));
          }
        });
      });
      req.on('error', reject);
      req.setTimeout(5000, () => { req.destroy(); reject(new Error('timeout')); });
    });
  } catch (e) {
    return null;
  }
}

let tunnelShortUrl = null;

function getTunnelInfo() {
  const wsUrl = tunnelUrl ? tunnelUrl.replace(/^https?:\/\//, (match) => {
    return match.startsWith('https') ? 'wss://' : 'ws://';
  }) : null;

  const isLocaltunnel = tunnelInstance && tunnelInstance.type === 'localtunnel';

  return {
    status: tunnelStatus,
    url: tunnelShortUrl || tunnelUrl,
    fullUrl: tunnelUrl,
    wsUrl: wsUrl,
    error: tunnelError,
    type: tunnelInstance ? tunnelInstance.type : null,
    bypassUrl: isLocaltunnel && tunnelUrl ? `${tunnelUrl}/tunnel-bypass` : null,
    passwordUrl: isLocaltunnel ? 'https://loca.lt/mytunnelpassword' : null
  };
}

function broadcastTunnelStatus() {
  const info = getTunnelInfo();
  const msg = JSON.stringify({
    type: 'TUNNEL_STATUS',
    payload: info
  });
  connectedPlayers.forEach((p) => {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(msg);
    }
  });
}

// ==========================================
// Message handlers
// ==========================================

function handleMessage(ws, message, playerId) {
  try {
    const data = JSON.parse(message);
    const { type, payload } = data;

    // Only log non-routine messages
    if (!['PING', 'LATENCY_UPDATE', 'GET_TUNNEL_STATUS', 'TOKEN_DRAGGING', 'TOKEN_DRAG_END'].includes(type)) {
      console.log(`[Server] Received ${type} from ${playerId}`);
    }

    switch (type) {
      case 'HOST_ROOM':
        handleHostRoom(ws, payload, playerId);
        break;

      case 'JOIN_ROOM':
        handleJoinRoom(ws, payload, playerId);
        break;

      case 'LEAVE_ROOM':
        handleLeaveRoom(playerId);
        break;

      case 'CHANGE_ROLE':
        handleChangeRole(playerId, payload);
        break;

      case 'CHANGE_LOBBY_ROLE':
        handleChangeLobbyRole(playerId, payload);
        break;

      case 'START_GLOBAL_SESSION':
        handleStartGlobalSession(playerId);
        break;

      case 'GAME_STATE_UPDATE':
        handleGameStateUpdate(playerId, payload);
        break;

      case 'MOVE_TOKEN':
        handleMoveToken(playerId, payload);
        break;

      case 'TOKEN_DRAGGING':
        handleRelayToRoom(playerId, 'TOKEN_DRAGGING', payload);
        break;

      case 'TOKEN_DRAG_END':
        handleRelayToRoom(playerId, 'TOKEN_DRAG_END', payload);
        break;

      case 'SPAWN_MONSTER':
        handleSpawnMonster(playerId, payload);
        break;

      case 'TOKEN_SPAWNED':
        handleTokenSpawned(playerId, payload);
        break;

      case 'UPDATE_HEALTH':
        handleUpdateHealth(playerId, payload);
        break;

      case 'START_COMBAT':
        handleStartCombat(playerId, payload);
        break;

      case 'DICE_ROLL':
        handleDiceRoll(playerId, payload);
        break;

      case 'CHAT_MESSAGE':
        handleChatMessage(playerId, payload);
        break;

      case 'REVEAL_MAP':
        handleRevealMap(playerId, payload);
        break;

      case 'ACTIVATE_SCENE':
        handleActivateScene(playerId, payload);
        break;

      case 'FULL_GAME_STATE':
        handleFullGameState(playerId, payload);
        break;

      case 'HOST_SETTINGS_UPDATE':
        handleHostSettingsUpdate(playerId, payload);
        break;

      case 'COMBAT_ENDED':
      case 'COMBATANT_ADDED':
      case 'COMBATANT_REMOVED':
      case 'INITIATIVE_UPDATED':
      case 'TURN_ADVANCED':
        handleRelayToRoom(playerId, type, payload);
        break;

      case 'SHOW_IMAGE_TO_PLAYERS':
        handleShowImageToPlayers(playerId, payload);
        break;

      case 'HIDE_IMAGE_FROM_PLAYERS':
        handleHideImageFromPlayers(playerId, payload);
        break;

      case 'PING':
        // Update last seen
        updatePlayerLastSeen(playerId);
        // Echo back as PONG with original payload
        handlePing(ws, playerId, payload);
        break;

      case 'LATENCY_UPDATE':
        handleLatencyUpdate(playerId, payload);
        break;

      case 'IDENTIFY':
        handleIdentify(playerId, payload);
        break;

      case 'OPEN_TUNNEL':
        handleOpenTunnel(ws, playerId);
        break;

      case 'CLOSE_TUNNEL':
        handleCloseTunnel(ws, playerId);
        break;

      case 'GET_TUNNEL_STATUS':
        handleGetTunnelStatus(ws, playerId);
        break;

      default:
        sendError(playerId, `Unknown message type: ${type}`);
    }
  } catch (error) {
    console.error('[Server] Error handling message:', error);
    sendError(playerId, 'Invalid message format');
  }
}

// Handler implementations
function handleHostRoom(ws, payload, playerId) {
  const roomCode = generateRoomCode();
  const password = payload.password || null;

  const room = new GameRoom(roomCode, playerId, payload.playerName, password);
  rooms.set(roomCode, room);

  room.addPlayer(playerId, ws, payload.playerName, ROLES.GAMEMASTER);

  ws.send(JSON.stringify({
    type: 'ROOM_CREATED',
    payload: {
      roomCode,
      password,
      hostId: playerId,
      role: ROLES.GAMEMASTER,
      permissions: PERMISSIONS[ROLES.GAMEMASTER]
    }
  }));

  console.log(`[Server] Room ${roomCode} created by ${payload.playerName}`);

  const p = connectedPlayers.get(playerId);
  if (p) {
    p.roomCode = roomCode;
    broadcastServerPlayers();
  }
}

function handleIdentify(playerId, payload) {
  const p = connectedPlayers.get(playerId);
  if (p) {
    p.name = payload.playerName;
    broadcastServerPlayers();
    console.log(`[Server] Player ${playerId} identified as ${payload.playerName}`);

    // Also update the player's name in their current room (if any)
    const room = findRoomByPlayer(playerId);
    if (room) {
      const roomPlayer = room.players.get(playerId);
      if (roomPlayer) {
        roomPlayer.name = payload.playerName;
        // Notify all players in the room about the name change
        room.broadcast({
          type: 'PLAYER_NAME_CHANGED',
          payload: {
            playerId,
            name: payload.playerName
          }
        });
      }
    }
  }
}

function broadcastServerPlayers() {
  const playersList = Array.from(connectedPlayers.entries()).map(([id, p]) => ({
    id,
    name: p.name || 'Unknown',
    roomCode: p.roomCode,
    lobbyRole: p.lobbyRole || 'player'
  }));
  const msg = JSON.stringify({
    type: 'SERVER_PLAYERS',
    payload: { players: playersList }
  });
  connectedPlayers.forEach((p) => {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(msg);
    }
  });
}

function handleChangeLobbyRole(playerId, payload) {
  const { targetPlayerId, newRole } = payload;
  const target = connectedPlayers.get(targetPlayerId);
  if (target) {
    target.lobbyRole = newRole;
    broadcastServerPlayers();
  }
}

function handleStartGlobalSession(playerId) {
  const roomCode = 'GAME-' + generateRoomCode().substring(0, 4);
  const hostP = connectedPlayers.get(playerId);
  const room = new GameRoom(roomCode, playerId, hostP ? hostP.name : 'Unknown');
  rooms.set(roomCode, room);

  connectedPlayers.forEach((p, id) => {
    // Only pull players who aren't already in a room
    if (!p.roomCode) {
      const assignedRole = (id === playerId) ? (p.lobbyRole || ROLES.GAMEMASTER) : (p.lobbyRole || ROLES.PLAYER);
      room.players.set(id, {
        ws: p.ws,
        name: p.name || 'Unknown',
        role: assignedRole,
        lastSeen: Date.now(),
        latency: null
      });
      p.roomCode = roomCode;

      p.ws.send(JSON.stringify({
        type: 'ROOM_JOINED',
        payload: {
          roomCode,
          role: assignedRole,
          permissions: PERMISSIONS[assignedRole],
          roomState: room.getRoomState()
        }
      }));
    }
  });

  // Request the host to send full game state to sync all clients
  const hostPlayer = room.players.get(playerId);
  if (hostPlayer && hostPlayer.ws.readyState === WebSocket.OPEN) {
    hostPlayer.ws.send(JSON.stringify({
      type: 'REQUEST_GAME_STATE',
      payload: { roomCode }
    }));
  }

  broadcastServerPlayers();
  console.log(`[Server] Global session ${roomCode} started by ${playerId}`);
}

function handleJoinRoom(ws, payload, playerId) {
  const { roomCode, playerName, password } = payload;
  const room = rooms.get(roomCode);

  if (!room) {
    return sendError(playerId, 'Room not found');
  }

  if (room.password && room.password !== password) {
    return sendError(playerId, 'Incorrect password');
  }

  // Choose role (default to PLAYER)
  const role = payload.role || ROLES.PLAYER;

  // Validate role choice
  if (!ROLES[role.toUpperCase()]) {
    return sendError(playerId, 'Invalid role');
  }

  room.addPlayer(playerId, ws, playerName, role);

  // Send room state to new player
  ws.send(JSON.stringify({
    type: 'ROOM_JOINED',
    payload: {
      roomCode,
      role,
      permissions: PERMISSIONS[role],
      roomState: room.getRoomState()
    }
  }));

  console.log(`[Server] ${playerName} joined ${roomCode} as ${role}`);

  const p = connectedPlayers.get(playerId);
  if (p) {
    p.roomCode = roomCode;
    broadcastServerPlayers();
  }
}

function handleLeaveRoom(playerId) {
  const room = findRoomByPlayer(playerId);
  if (room) {
    const player = room.players.get(playerId);
    const playerName = player?.name || 'Unknown';
    const roomCode = room.roomCode;

    const shouldDelete = room.removePlayer(playerId);

    if (shouldDelete) {
      rooms.delete(roomCode);
      console.log(`[Server] Room ${roomCode} deleted (empty)`);
    } else {
      console.log(`[Server] ${playerName} left ${roomCode}`);
    }

    const p = connectedPlayers.get(playerId);
    if (p) {
      p.roomCode = null;
      broadcastServerPlayers();
    }
  }
}

function handleChangeRole(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const { newRole } = payload;

  // Only gamemaster or host can change roles
  const player = room.players.get(playerId);
  if (player.role !== ROLES.GAMEMASTER && playerId !== room.hostId) {
    return sendError(playerId, 'Insufficient permissions to change roles');
  }

  const success = room.changeRole(payload.targetPlayerId, newRole);
  if (!success) {
    sendError(playerId, 'Failed to change role');
  }
}

function handleGameStateUpdate(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // All players can update game state
  room.updateGameState(payload.state, playerId);
}

function handleMoveToken(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // Check permissions
  if (!hasPermission(player.role, 'canMoveTokens')) {
    return sendError(playerId, 'No permission to move tokens');
  }

  // Broadcast move to all players
  room.broadcast({
    type: 'TOKEN_MOVED',
    payload: {
      tokenId: payload.tokenId,
      gridX: payload.gridX,
      gridY: payload.gridY,
      movedBy: playerId
    }
  });
}

function handleRelayToRoom(playerId, type, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return;

  // Relay message to all other players in the room
  room.broadcast({
    type: type,
    payload: payload
  }, playerId);
}

function handleTokenSpawned(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  // Broadcast token spawn to all other players
  room.broadcast({
    type: 'TOKEN_SPAWNED',
    payload: {
      tokenData: payload.tokenData,
      gridX: payload.gridX,
      gridY: payload.gridY,
      spawnedBy: playerId
    }
  }, playerId);
}

function handleSpawnMonster(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // Only gamemaster can spawn monsters
  if (!hasPermission(player.role, 'canSpawnMonsters')) {
    return sendError(playerId, 'No permission to spawn monsters');
  }

  const monsterId = `monster-${uuidv4()}`;
  const monsterData = {
    id: monsterId,
    ...payload.monsterData,
    gridX: payload.gridX,
    gridY: payload.gridY,
    spawnedBy: playerId
  };

  room.broadcast({
    type: 'MONSTER_SPAWNED',
    payload: monsterData
  });
}

function handleShowImageToPlayers(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);
  if (player.role !== ROLES.GAMEMASTER) {
    return sendError(playerId, 'Only the GM can show handouts to players');
  }

  if (!payload || !payload.imageUrl) {
    return sendError(playerId, 'Missing imageUrl');
  }

  const imageId = payload.imageId || `handout-${Date.now()}`;
  const name = typeof payload.name === 'string' ? payload.name.slice(0, 120) : null;
  room.broadcast({
    type: 'IMAGE_SHOWN_TO_PLAYERS',
    payload: { imageId, imageUrl: payload.imageUrl, name }
  });
}

function handleHideImageFromPlayers(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);
  if (player.role !== ROLES.GAMEMASTER) {
    return sendError(playerId, 'Only the GM can dismiss handouts for everyone');
  }

  room.broadcast({
    type: 'IMAGE_HIDDEN_FROM_PLAYERS',
    payload: { imageId: payload?.imageId || null }
  });
}

function handleUpdateHealth(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // Gamemaster can update any health
  // Players can only update their own
  if (player.role !== ROLES.GAMEMASTER && payload.entityId !== playerId) {
    return sendError(playerId, 'Can only update your own health');
  }

  room.broadcast({
    type: 'HEALTH_UPDATED',
    payload: {
      entityId: payload.entityId,
      hp: payload.hp,
      maxHp: payload.maxHp
    }
  });
}

function handleStartCombat(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // Only gamemaster can start combat
  if (!hasPermission(player.role, 'canControlCombat')) {
    return sendError(playerId, 'No permission to start combat');
  }

  room.broadcast({
    type: 'COMBAT_STARTED',
    payload: {
      turnOrder: payload.turnOrder,
      startedBy: playerId
    }
  });
}

function handleDiceRoll(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  room.broadcast({
    type: 'DICE_ROLL',
    payload: {
      playerId,
      playerName: player.name,
      notation: payload.notation,
      result: payload.result,
      type: payload.type,
      timestamp: Date.now()
    }
  });
}

function handleChatMessage(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  room.broadcast({
    type: 'CHAT_MESSAGE',
    payload: {
      playerId,
      playerName: player.name,
      message: payload.message,
      timestamp: Date.now()
    }
  });
}

function handleRevealMap(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // Only gamemaster can reveal map
  if (!hasPermission(player.role, 'canOverrideFog')) {
    return sendError(playerId, 'No permission to reveal map');
  }

  room.broadcast({
    type: 'MAP_REVEALED',
    payload: {
      area: payload.area,
      revealedBy: playerId
    }
  });
}

function handleActivateScene(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  const player = room.players.get(playerId);

  // Only gamemaster can activate scene
  if (player.role !== ROLES.GAMEMASTER) {
    return sendError(playerId, 'No permission to activate scene');
  }

  room.broadcast({
    type: 'REMOTE_SCENE_ACTIVATED',
    payload: {
      scene: payload.scene,
      activatedBy: playerId
    }
  });
}

function handleFullGameState(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  // Only host/GM can send full game state
  if (playerId !== room.hostId) {
    return sendError(playerId, 'Only host can send full game state');
  }

  room.gameState = {
    ...room.gameState,
    ...payload,
    lastFullSyncAt: Date.now()
  };
  room.lastActivity = Date.now();

  // Relay to all other players in the room
  room.broadcast({
    type: 'FULL_GAME_STATE',
    payload: payload
  }, playerId); // exclude sender
}

function handleHostSettingsUpdate(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return sendError(playerId, 'Not in a room');

  // Only host/GM can broadcast settings
  if (playerId !== room.hostId) {
    return sendError(playerId, 'Only host can update settings');
  }

  // Relay to all other players in the room
  room.broadcast({
    type: 'HOST_SETTINGS_UPDATE',
    payload: payload
  }, playerId); // exclude sender
}

function handlePing(ws, playerId, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'PONG',
      payload: payload || {}
    }));
  }
}

function handleLatencyUpdate(playerId, payload) {
  const room = findRoomByPlayer(playerId);
  if (!room) return;

  const player = room.players.get(playerId);
  if (player) {
    player.latency = payload.latency;
    room.broadcast({
      type: 'PLAYER_LATENCY_UPDATE',
      payload: {
        playerId,
        latency: payload.latency
      }
    });
  }
}

// Tunnel message handlers
async function handleOpenTunnel(ws, playerId) {
  try {
    const tunnelUrlResult = await openTunnel(currentServerPort);
    ws.send(JSON.stringify({
      type: 'TUNNEL_OPENED',
      payload: getTunnelInfo()
    }));
  } catch (error) {
    ws.send(JSON.stringify({
      type: 'TUNNEL_ERROR',
      payload: { error: error.message }
    }));
  }
}

function handleCloseTunnel(ws, playerId) {
  closeTunnel();
  ws.send(JSON.stringify({
    type: 'TUNNEL_CLOSED',
    payload: { status: 'closed' }
  }));
}

function handleGetTunnelStatus(ws, playerId) {
  ws.send(JSON.stringify({
    type: 'TUNNEL_STATUS',
    payload: getTunnelInfo()
  }));
}

// Helper functions
function findRoomByPlayer(playerId) {
  for (const room of rooms.values()) {
    if (room.players.has(playerId)) {
      return room;
    }
  }
  return null;
}

function sendError(playerId, message) {
  const p = connectedPlayers.get(playerId);
  if (p && p.ws.readyState === WebSocket.OPEN) {
    p.ws.send(JSON.stringify({
      type: 'ERROR',
      payload: { message }
    }));
    return;
  }
  const room = findRoomByPlayer(playerId);
  if (room) {
    const player = room.players.get(playerId);
    if (player && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(JSON.stringify({
        type: 'ERROR',
        payload: { message }
      }));
    }
  }
}

function updatePlayerLastSeen(playerId) {
  const room = findRoomByPlayer(playerId);
  if (room && room.players.has(playerId)) {
    room.players.get(playerId).lastSeen = Date.now();
    room.lastActivity = Date.now();
  }
}

// Heartbeat and cleanup
function startHeartbeat() {
  setInterval(() => {
    // Send ping to all connected clients
    rooms.forEach(room => {
      room.players.forEach((player, playerId) => {
        if (player.ws.readyState === WebSocket.OPEN) {
          try {
            player.ws.send(JSON.stringify({ type: 'PING' }));
          } catch (error) {
            console.error(`[Server] Heartbeat error for ${playerId}:`, error);
          }
        }
      });
    });

    // Cleanup inactive rooms
    const inactiveRooms = [];
    rooms.forEach((room, roomCode) => {
      if (room.isInactive()) {
        inactiveRooms.push(roomCode);
      }
    });

    inactiveRooms.forEach(roomCode => {
      const room = rooms.get(roomCode);
      if (room) {
        // Close all connections
        room.players.forEach(player => {
          if (player.ws.readyState === WebSocket.OPEN) {
            player.ws.close(1000, 'Room closed due to inactivity');
          }
        });
        rooms.delete(roomCode);
        console.log(`[Server] Cleaned up inactive room: ${roomCode}`);
      }
    });
  }, HEARTBEAT_INTERVAL);
}

// Track current server port for tunnel
let currentServerPort = DEFAULT_PORT;

// ==========================================
// Localtunnel Bypass Helpers
// ==========================================

/**
 * Generate a standalone bypass page that automatically submits the localtunnel
 * splash screen password using the visitor's IP address.
 * The localtunnel splash page requires the server's public IP as the "password".
 * This page fetches the visitor's IP and auto-submits it.
 */
function generateTunnelBypassPage() {
  const tunnelHost = tunnelUrl ? new URL(tunnelUrl).hostname : 'unknown.loca.lt';
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>🎲 D&D VTT - Connecting...</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', system-ui, sans-serif;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
      color: #e0e0e0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .container {
      text-align: center;
      padding: 40px;
      max-width: 500px;
    }
    .title { font-size: 2em; margin-bottom: 10px; }
    .subtitle { color: #aaa; margin-bottom: 30px; }
    .spinner {
      width: 50px; height: 50px;
      border: 4px solid rgba(255,255,255,0.1);
      border-top-color: #e94560;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 20px auto;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .status { margin-top: 20px; color: #aaa; font-size: 0.9em; }
    .error { color: #e94560; margin-top: 15px; display: none; }
    .manual-link {
      display: none;
      margin-top: 20px;
      padding: 12px 24px;
      background: #e94560;
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-weight: bold;
    }
    .manual-link:hover { background: #c73e54; }
  </style>
</head>
<body>
  <div class="container">
    <div class="title">🎲 D&D Virtual Tabletop</div>
    <div class="subtitle">Connecting to game server...</div>
    <div class="spinner" id="spinner"></div>
    <div class="status" id="status">Bypassing tunnel security check...</div>
    <div class="error" id="error"></div>
    <a class="manual-link" id="manualLink" href="/">Click here if not redirected</a>
  </div>
  <script>
    (async function() {
      const status = document.getElementById('status');
      const error = document.getElementById('error');
      const spinner = document.getElementById('spinner');
      const manualLink = document.getElementById('manualLink');

      try {
        // Step 1: Get the server's public IP (what localtunnel expects as password)
        status.textContent = 'Fetching tunnel credentials...';
        
        // Try to get the tunnel password by fetching our own endpoint with bypass header
        // The localtunnel password is the server host's public IP
        let serverIP = '';
        
        // Try multiple IP detection services
        const ipServices = [
          'https://api.ipify.org?format=text',
          'https://icanhazip.com',
          'https://ifconfig.me/ip'
        ];
        
        // Actually, localtunnel wants the SERVER's IP, not the client's IP
        // The password shown on localtunnel splash is the tunnel server's external IP
        // We need to just submit the form - let's try fetching with the bypass header first
        
        status.textContent = 'Connecting to game server...';
        
        // Try direct fetch with bypass header (this works if localtunnel respects it)
        try {
          const resp = await fetch('/', {
            headers: { 'bypass-tunnel-reminder': 'DnD-VTT' }
          });
          if (resp.ok) {
            const text = await resp.text();
            if (text.includes('D&D') || text.includes('<!DOCTYPE') || text.includes('<html')) {
              // Success! The bypass header worked, redirect to main page
              status.textContent = 'Connected! Loading game...';
              // Set cookie for future requests
              document.cookie = 'bypass-tunnel-reminder=DnD-VTT; path=/; SameSite=Lax';
              window.location.href = '/';
              return;
            }
          }
        } catch (e) {
          console.log('Direct bypass failed, trying alternative...', e);
        }
        
        // Alternative: Try to get the password from the tunnel splash page
        // and auto-submit it
        status.textContent = 'Attempting alternative bypass...';
        
        // Fetch the main page to see if we get the splash screen HTML
        try {
          const splashResp = await fetch('/', { redirect: 'follow' });
          const splashHtml = await splashResp.text();
          
          // Check if this is the localtunnel splash page
          if (splashHtml.includes('localtunnel') || splashHtml.includes('loca.lt')) {
            // Extract the expected IP/password from the page if possible
            // The splash page has a form that needs the endpoint IP
            // Try submitting with common patterns
            
            // Get our own public IP to use as the password
            for (const service of ipServices) {
              try {
                const ipResp = await fetch(service);
                if (ipResp.ok) {
                  serverIP = (await ipResp.text()).trim();
                  break;
                }
              } catch (e) { continue; }
            }
            
            if (serverIP) {
              status.textContent = 'Submitting tunnel password...';
              // Submit the localtunnel form
              const formData = new URLSearchParams();
              formData.append('endpoint', serverIP);
              
              const submitResp = await fetch('/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
              });
              
              if (submitResp.ok || submitResp.redirected) {
                status.textContent = 'Connected! Loading game...';
                document.cookie = 'bypass-tunnel-reminder=DnD-VTT; path=/; SameSite=Lax';
                setTimeout(() => { window.location.href = '/'; }, 500);
                return;
              }
            }
          } else if (splashHtml.includes('<!DOCTYPE') || splashHtml.includes('<div id=')) {
            // We already got through! Redirect.
            status.textContent = 'Connected! Loading game...';
            window.location.href = '/';
            return;
          }
        } catch (e) {
          console.log('Splash bypass failed:', e);
        }
        
        // If all automatic methods fail, show manual instructions
        spinner.style.display = 'none';
        status.textContent = 'Automatic bypass failed. Please try manually:';
        error.style.display = 'block';
        error.innerHTML = 
          '<p style="margin-bottom:10px">The localtunnel splash page requires a password.</p>' +
          '<p style="margin-bottom:10px">Go to <a href="https://loca.lt/mytunnelpassword" target="_blank" style="color:#4fc3f7">loca.lt/mytunnelpassword</a> to get your password, then enter it on the splash page.</p>' +
          '<p>Or ask the game host for the server\\'s public IP address.</p>';
        manualLink.style.display = 'inline-block';
        manualLink.href = '${tunnelUrl || "/"}';
        
      } catch (err) {
        spinner.style.display = 'none';
        status.textContent = 'Connection error';
        error.style.display = 'block';
        error.textContent = err.message;
        manualLink.style.display = 'inline-block';
      }
    })();
  </script>
</body>
</html>`;
}

/**
 * Inject a small script into HTML pages that helps with localtunnel bypass.
 * This adds the bypass-tunnel-reminder header to all fetch/XHR requests
 * and sets a cookie that localtunnel checks.
 */
function injectTunnelBypassScript(htmlContent) {
  const bypassScript = `
<script>
// Localtunnel bypass: Add bypass header + auto-retry for 502 errors
(function() {
  // Set bypass cookie
  document.cookie = 'bypass-tunnel-reminder=DnD-VTT; path=/; SameSite=Lax';
  
  // Monkey-patch fetch to include bypass header AND retry on 502/503 errors
  const originalFetch = window.fetch;
  window.fetch = function(url, options) {
    options = options || {};
    options.headers = options.headers || {};
    if (options.headers instanceof Headers) {
      options.headers.set('bypass-tunnel-reminder', 'DnD-VTT');
    } else if (Array.isArray(options.headers)) {
      options.headers.push(['bypass-tunnel-reminder', 'DnD-VTT']);
    } else {
      options.headers['bypass-tunnel-reminder'] = 'DnD-VTT';
    }
    
    // Auto-retry logic for tunnel proxy errors (502/503)
    const maxRetries = 3;
    const retryDelay = 1500; // 1.5s between retries
    
    const fetchWithRetry = (attempt) => {
      return originalFetch.call(window, url, options).then(response => {
        if ((response.status === 502 || response.status === 503) && attempt < maxRetries) {
          return new Promise(resolve => {
            setTimeout(() => resolve(fetchWithRetry(attempt + 1)), retryDelay * attempt);
          });
        }
        return response;
      }).catch(err => {
        if (attempt < maxRetries) {
          return new Promise(resolve => {
            setTimeout(() => resolve(fetchWithRetry(attempt + 1)), retryDelay * attempt);
          });
        }
        throw err;
      });
    };
    
    return fetchWithRetry(1);
  };
  
  // Monkey-patch XMLHttpRequest to include bypass header
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function() {
    this._bypassSet = false;
    return originalXHROpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function() {
    if (!this._bypassSet) {
      try { this.setRequestHeader('bypass-tunnel-reminder', 'DnD-VTT'); } catch(e) {}
      this._bypassSet = true;
    }
    return originalXHRSend.apply(this, arguments);
  };
})();
</script>`;

  // Inject right after <head> tag
  if (htmlContent.includes('<head>')) {
    return htmlContent.replace('<head>', '<head>' + bypassScript);
  } else if (htmlContent.includes('<HEAD>')) {
    return htmlContent.replace('<HEAD>', '<HEAD>' + bypassScript);
  } else {
    // Prepend if no head tag found
    return bypassScript + htmlContent;
  }
}

// Parse a data: URL body and save it to disk. On success, writes the file
// into both dist/ (served now) and public/ (survives rebuilds), then replies
// with { url: '/assets/uploads/<name>' }.
function handleUploadMap(req, res) {
  const sendJson = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(obj));
  };

  let bytesReceived = 0;
  let aborted = false;
  const chunks = [];
  req.on('data', (chunk) => {
    bytesReceived += chunk.length;
    if (bytesReceived > MAX_UPLOAD_BYTES) {
      aborted = true;
      sendJson(413, { error: 'upload too large' });
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    if (aborted) return;
    let body;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch (err) {
      return sendJson(400, { error: 'invalid JSON' });
    }

    const { filename, dataUrl, roomCode, playerId } = body || {};
    if (!filename || !dataUrl || !roomCode || !playerId) {
      return sendJson(400, { error: 'filename, dataUrl, roomCode, playerId required' });
    }

    const room = rooms.get(roomCode);
    if (!room) return sendJson(404, { error: 'room not found' });
    const player = room.players.get(playerId);
    if (!player) return sendJson(403, { error: 'player not in room' });
    if (player.role !== ROLES.GAMEMASTER) {
      return sendJson(403, { error: 'only the GM can upload maps' });
    }

    const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
    if (!match) return sendJson(400, { error: 'dataUrl must be base64 data URL' });
    const mime = match[1].toLowerCase();
    if (!ALLOWED_UPLOAD_MIMES.has(mime)) {
      return sendJson(415, { error: `unsupported mime: ${mime}` });
    }
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > MAX_UPLOAD_BYTES) {
      return sendJson(413, { error: 'decoded upload too large' });
    }

    const ext = (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/g, '');
    const safeName = String(filename).replace(/[^a-z0-9_.-]/gi, '_').slice(0, 80);
    const stem = safeName.replace(/\.[^.]+$/, '') || 'map';
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const outName = `${stem}-${unique}.${ext}`;
    const relativeUrl = `/${UPLOADS_SUBDIR.replace(/\\/g, '/')}/${outName}`;

    try {
      fs.mkdirSync(UPLOADS_DIST_DIR, { recursive: true });
      fs.mkdirSync(UPLOADS_PUBLIC_DIR, { recursive: true });
      const distPath = path.join(UPLOADS_DIST_DIR, outName);
      const publicPath = path.join(UPLOADS_PUBLIC_DIR, outName);
      fs.writeFileSync(distPath, buf);
      fs.writeFileSync(publicPath, buf);
    } catch (err) {
      console.error('[upload-map] write failed:', err);
      return sendJson(500, { error: 'write failed' });
    }

    console.log(`[upload-map] ${player.name} uploaded ${outName} (${buf.length} bytes)`);
    sendJson(200, { url: relativeUrl, size: buf.length, mime });
  });
  req.on('error', (err) => {
    if (!aborted) sendJson(500, { error: err.message });
  });
}

// List files/directories under public/assets for the Server File Picker.
// Mirrors the Vite dev-server middleware so the picker works in production
// mode too. Restricts navigation to the public/assets tree.
function handleListFiles(parsedUrl, res) {
  const sendJson = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(obj));
  };

  const assetsRoot = path.resolve(PUBLIC_DIR, 'assets');
  const requested = parsedUrl.query.path;
  let dirPath;
  if (!requested || requested === 'root') {
    dirPath = assetsRoot;
  } else if (requested.startsWith('/assets')) {
    // Web path form: /assets/uploads -> <public>/assets/uploads
    const rel = requested.replace(/^\/assets\/?/, '');
    dirPath = path.resolve(assetsRoot, rel);
  } else {
    dirPath = path.resolve(requested);
  }

  // Path traversal guard: must stay under public/assets.
  if (!dirPath.startsWith(assetsRoot)) {
    return sendJson(403, { error: 'path outside assets root' });
  }

  try {
    if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
      return sendJson(404, { error: 'directory not found' });
    }
    // Return web-relative paths (/assets/...) so the picker's selection
    // directly produces a URL the client (and all players) can fetch.
    const toWebPath = (absPath) => {
      const rel = path.relative(assetsRoot, absPath).replace(/\\/g, '/');
      return '/assets' + (rel ? '/' + rel : '');
    };
    const items = fs.readdirSync(dirPath).map((item) => {
      const itemPath = path.join(dirPath, item);
      const stats = fs.statSync(itemPath);
      return {
        name: item,
        path: toWebPath(itemPath),
        isDirectory: stats.isDirectory(),
        size: stats.size
      };
    });
    const parent = dirPath === assetsRoot ? dirPath : path.dirname(dirPath);
    sendJson(200, {
      currentPath: toWebPath(dirPath),
      parentPath: toWebPath(parent),
      items
    });
  } catch (err) {
    console.error('[list-files] error:', err);
    sendJson(500, { error: err.message });
  }
}

// HTTP request handler for REST API endpoints
function handleHttpRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, bypass-tunnel-reminder');
  // Bypass localtunnel splash page for subsequent requests
  res.setHeader('bypass-tunnel-reminder', 'DnD-VTT');
  // Keep connections alive to prevent 408 timeouts through the tunnel
  res.setHeader('Connection', 'keep-alive');

  const diceTextThemeMatch = pathname.match(
    /^\/assets\/dice-box\/themes\/dice-text-([0-9a-fA-F]{6})\/(theme\.config\.json|diffuse-(?:light|dark)\.svg)$/
  );
  if (diceTextThemeMatch && req.method === 'GET') {
    const [, hexColor, assetName] = diceTextThemeMatch;
    if (assetName === 'theme.config.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        name: `Custom Text #${hexColor.toUpperCase()}`,
        systemName: `dice-text-${hexColor.toLowerCase()}`,
        extends: 'default',
        material: {
          type: 'color',
          diffuseTexture: { light: 'diffuse-light.svg', dark: 'diffuse-dark.svg' },
          diffuseLevel: 1
        },
        diceAvailable: ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']
      }));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
    res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><filter id="tint"><feFlood flood-color="#${hexColor}" result="color"/><feComposite in="color" in2="SourceAlpha" operator="in"/></filter></defs><image width="1024" height="1024" href="/assets/dice-box/themes/default/diffuse-light.png" filter="url(#tint)"/></svg>`);
    return;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Localtunnel bypass page - serves a page that automatically bypasses the splash screen
  // Visitors should use this URL: https://xxx.loca.lt/tunnel-bypass
  if (pathname === '/tunnel-bypass') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(generateTunnelBypassPage());
    return;
  }

  // API Routes
  if (pathname === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      server: 'D&D VTT Server',
      version: '1.1.0',
      port: currentServerPort,
      rooms: rooms.size,
      players: connectedPlayers.size,
      tunnel: getTunnelInfo()
    }));
    return;
  }

  if (pathname === '/api/tunnel' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getTunnelInfo()));
    return;
  }

  if (pathname === '/api/tunnel/open' && req.method === 'POST') {
    openTunnel(currentServerPort)
      .then(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(getTunnelInfo()));
      })
      .catch((error) => {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      });
    return;
  }

  if (pathname === '/api/tunnel/close' && req.method === 'POST') {
    closeTunnel();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'closed' }));
    return;
  }

  if (pathname === '/api/upload-map' && req.method === 'POST') {
    handleUploadMap(req, res);
    return;
  }

  if (pathname === '/api/list-files' && req.method === 'GET') {
    handleListFiles(parsedUrl, res);
    return;
  }

  // Serve static files from dist directory (built frontend)
  if (fs.existsSync(STATIC_DIR)) {
    // Resolve the file path, defaulting to index.html for SPA routing
    let filePath = path.join(STATIC_DIR, pathname === '/' ? 'index.html' : pathname);

    // Security: prevent directory traversal
    const resolvedPath = path.resolve(filePath);
    if (!resolvedPath.startsWith(path.resolve(STATIC_DIR))) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    // Check if file exists
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      // For HTML files, inject the tunnel bypass script
      if (ext === '.html' && tunnelInstance && tunnelInstance.type === 'localtunnel') {
        let htmlContent = fs.readFileSync(filePath, 'utf8');
        htmlContent = injectTunnelBypassScript(htmlContent);
        res.writeHead(200, { 
          'Content-Type': contentType,
          'Set-Cookie': 'bypass-tunnel-reminder=DnD-VTT; Path=/; SameSite=Lax'
        });
        res.end(htmlContent);
        return;
      }

      // Cache static assets aggressively to reduce tunnel proxy load
      const cacheControl = ['.js', '.css', '.woff', '.woff2', '.ttf', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif'].includes(ext)
        ? 'public, max-age=86400' // Cache assets for 24 hours
        : 'public, max-age=300';  // Cache other files for 5 minutes
      res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheControl });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // For SPA: serve index.html for any non-file route (client-side routing)
    const indexPath = path.join(STATIC_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      let htmlContent = fs.readFileSync(indexPath, 'utf8');
      // Inject bypass script when using localtunnel
      if (tunnelInstance && tunnelInstance.type === 'localtunnel') {
        htmlContent = injectTunnelBypassScript(htmlContent);
      }
      // Set cookie to help bypass localtunnel splash on subsequent loads
      res.writeHead(200, { 
        'Content-Type': 'text/html',
        'Set-Cookie': 'bypass-tunnel-reminder=DnD-VTT; Path=/; SameSite=Lax'
      });
      res.end(htmlContent);
      return;
    }
  }

  // Fallback: server info page (when no dist build exists)
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`
    <html>
      <head><title>D&D VTT Server</title></head>
      <body style="font-family: sans-serif; background: #1a1a2e; color: #eee; padding: 40px; max-width: 700px; margin: 0 auto;">
        <h1>🎲 D&D VTT Server</h1>
        <p>Server is running on port ${currentServerPort}</p>
        <p>Active rooms: ${rooms.size} | Connected players: ${connectedPlayers.size}</p>
        <p>Tunnel: ${tunnelStatus}${tunnelUrl ? ' - <a href="' + tunnelUrl + '" style="color:#4CAF50">' + tunnelUrl + '</a>' : ''}</p>
        <hr>
        <h3>⚠️ No Web Client Build Found</h3>
        <p>To allow browser players to join, build the frontend first:</p>
        <pre style="background:#0d1117;padding:15px;border-radius:8px;overflow-x:auto;"><code>cd ${path.resolve(__dirname, '..')}
npm run build</code></pre>
        <p>Then restart the server. Players will be able to open <code>http://localhost:${currentServerPort}</code> in their browser to join.</p>
        <hr>
        <h3>API Endpoints:</h3>
        <ul>
          <li><code>GET /api/status</code> - Server status</li>
          <li><code>GET /api/tunnel</code> - Tunnel status</li>
          <li><code>POST /api/tunnel/open</code> - Open online tunnel</li>
          <li><code>POST /api/tunnel/close</code> - Close online tunnel</li>
        </ul>
        <p>WebSocket: <code>ws://localhost:${currentServerPort}</code></p>
        ${tunnelUrl ? `<p>Online: <code>${tunnelUrl.replace(/^https?:\/\//, (m) => m.startsWith('https') ? 'wss://' : 'ws://')}</code></p>` : ''}
      </body>
    </html>
  `);
}

// Main server setup
function startServer(port = DEFAULT_PORT) {
  currentServerPort = port;
  const server = http.createServer(handleHttpRequest);
  
  // Increase server timeouts to prevent 408 errors through tunnels
  server.timeout = 120000; // 2 minutes (default is 2 min but be explicit)
  server.keepAliveTimeout = 65000; // 65 seconds (longer than typical proxy timeout)
  server.headersTimeout = 70000; // Must be greater than keepAliveTimeout
  server.requestTimeout = 0; // Disable request timeout (prevents 408 on slow tunnel connections)
  
  const wss = new WebSocket.Server({ server });

  console.log(`[Server] Starting on port ${port}...`);

  // Upgrade handler for WebSocket connections through tunnels
  server.on('upgrade', (req, socket, head) => {
    // Disable socket timeout for WebSocket connections (prevents drops through tunnels)
    socket.setTimeout(0);
    socket.setNoDelay(true);
    socket.setKeepAlive(true, 30000);
  });

  wss.on('connection', (ws, req) => {
    const playerId = uuidv4();
    console.log(`[Server] New connection: ${playerId}`);

    // Attach player ID to WebSocket
    ws.playerId = playerId;

    ws.on('message', (data) => {
      handleMessage(ws, data.toString(), playerId);
    });

    // Add to connected players
    connectedPlayers.set(playerId, { ws, name: 'Unknown', roomCode: null, lobbyRole: 'player' });
    broadcastServerPlayers();

    ws.on('close', (code, reason) => {
      console.log(`[Server] Connection closed: ${playerId} (${code})`);
      handleLeaveRoom(playerId);
      connectedPlayers.delete(playerId);
      broadcastServerPlayers();
    });

    ws.on('error', (error) => {
      console.error(`[Server] WebSocket error for ${playerId}:`, error);
      handleLeaveRoom(playerId);
    });

    // Send welcome message with tunnel info
    ws.send(JSON.stringify({
      type: 'CONNECTED',
      payload: {
        playerId,
        message: 'Connected to D&D VTT Server',
        serverVersion: '1.1.0',
        tunnel: getTunnelInfo()
      }
    }));
  });

  server.listen(port, () => {
    console.log(`[Server] WebSocket server running on ws://localhost:${port}`);
    console.log(`[Server] HTTP API available at http://localhost:${port}/api/status`);
    console.log(`[Server] Ready to accept connections`);
    console.log(`[Server] To enable online mode, use the Network Menu or POST to /api/tunnel/open`);
  });

  // Start heartbeat/cleanup
  startHeartbeat();

  // Check for --online flag to auto-open tunnel
  if (process.argv.includes('--online')) {
    console.log('[Server] --online flag detected, opening tunnel...');
    openTunnel(port).catch(err => {
      console.error('[Server] Failed to auto-open tunnel:', err.message);
    });
  }

  return server;
}

// Allow port to be specified via command line or environment
const PORT = process.env.PORT || process.argv.find(arg => /^\d+$/.test(arg)) || DEFAULT_PORT;

// Start server if run directly
if (require.main === module) {
  startServer(parseInt(PORT));
}

module.exports = { startServer, ROLES, PERMISSIONS };
