const { app, BrowserWindow, ipcMain, protocol, net, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs').promises;

// Track windows
let gmWindow = null;
let playerWindow = null;
const fs = require('fs').promises;
const { loadMapData } = require('./src/utils/mapLoader');

/**
 * Helper to resolve a filesystem path to a web-accessible relative path
 * @param {string} filePath - Absolute or relative filesystem path
 * @returns {string} - Relative path starting with /assets/ or a local:// URL
 */
function resolveToWebPath(filePath) {
  if (!filePath) return null;

  // Normalize the path with forward slashes
  let normalizedPath = filePath.replace(/\\/g, '/');
  const projectRoot = __dirname.replace(/\\/g, '/');

  // 1. Check for public/assets pattern (most common)
  const publicAssetsPatterns = ['/public/assets/', 'public/assets/'];
  for (const pattern of publicAssetsPatterns) {
    const idx = normalizedPath.indexOf(pattern);
    if (idx !== -1) {
      // Find where "assets/" starts in the substring
      const assetsSubIdx = normalizedPath.indexOf('assets/', idx);
      return '/' + normalizedPath.substring(assetsSubIdx);
    }
  }

  // 2. Check for just assets/ pattern
  const assetsPatterns = ['/assets/', 'assets/'];
  for (const pattern of assetsPatterns) {
    const idx = normalizedPath.indexOf(pattern);
    if (idx !== -1) {
      // Only return if it actually starts after a delimiter or at string start
      if (idx === 0 || normalizedPath[idx - 1] === '/') {
        return normalizedPath.substring(idx.startsWith('/') ? 0 : -1).startsWith('/')
          ? normalizedPath.substring(idx)
          : '/' + normalizedPath.substring(idx);
      }
    }
  }

  // 3. Check for public/ pattern
  if (normalizedPath.includes('/public/')) {
    const idx = normalizedPath.indexOf('/public/');
    return normalizedPath.substring(idx + '/public'.length);
  }

  // 4. Within project root but outside public
  const absolutePath = path.resolve(filePath);
  const normalizedAbsPath = absolutePath.replace(/\\/g, '/');
  if (normalizedAbsPath.startsWith(projectRoot)) {
    return normalizedAbsPath.substring(projectRoot.length);
  }

  // 5. External file - use local:// protocol
  return `local://${normalizedAbsPath}`;
}

// Register local:// protocol for loading files from filesystem
function registerLocalProtocol() {
  protocol.handle('local', async (request) => {
    try {
      // Extract the file path from the URL
      // local://C:/path/to/file -> C:/path/to/file
      // local:///C:/path/to/file -> C:/path/to/file (handle triple slash case)
      let filePath = request.url.slice('local://'.length);

      // Remove leading slash if it's a Windows path (e.g., /C:/...)
      if (filePath.match(/^\/[A-Za-z]:\//)) {
        filePath = filePath.slice(1);
      }

      // Decode URI components (handles spaces, special chars)
      filePath = decodeURIComponent(filePath);

      // Normalize path separators for the current OS
      filePath = path.normalize(filePath);

      console.log('[Electron] Local protocol request:', filePath);

      // Security check: resolve to absolute path and verify it exists
      const resolvedPath = path.resolve(filePath);

      // Verify file exists before serving
      try {
        await fs.access(resolvedPath);
      } catch {
        console.error('[Electron] File not found:', resolvedPath);
        return new Response('File not found', { status: 404 });
      }

      // Read the file and return it as a response
      const fileContent = await fs.readFile(resolvedPath);
      const ext = path.extname(resolvedPath).toLowerCase();

      // Determine content type
      const contentTypes = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.webm': 'video/webm',
        '.mp4': 'video/mp4',
        '.json': 'application/json',
        '.svg': 'image/svg+xml'
      };

      const contentType = contentTypes[ext] || 'application/octet-stream';

      return new Response(fileContent, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache'
        }
      });
    } catch (error) {
      console.error('[Electron] Local protocol error:', error);
      return new Response('File not found', { status: 404 });
    }
  });
}

function createWindow() {
  gmWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true // Keep security enabled
    },
    icon: path.join(__dirname, 'assets/icons/app-icon.png'),
    title: 'Neon Strikers'
  });

  // In production, load the built files
  if (app.isPackaged) {
    gmWindow.loadFile(path.join(__dirname, 'dist/index.html'));
  } else {
    // In development, load from Vite dev server
    gmWindow.loadURL('http://localhost:5173');
    gmWindow.webContents.openDevTools();
  }

  gmWindow.on('closed', () => {
    gmWindow = null;
    if (playerWindow) {
      playerWindow.close();
    }
  });
}

// Display and Player Window Handlers
ipcMain.handle('get-displays', async () => {
  const displays = screen.getAllDisplays();
  return displays.map(d => ({
    id: d.id,
    bounds: d.bounds,
    workArea: d.workArea,
    scaleFactor: d.scaleFactor,
    isPrimary: d.id === screen.getPrimaryDisplay().id
  }));
});

ipcMain.handle('launch-player-window', async (event, { displayId, fullscreen }) => {
  if (playerWindow) {
    playerWindow.focus();
    return { success: true, message: 'Player window already open' };
  }

  const displays = screen.getAllDisplays();
  const targetDisplay = displays.find(d => d.id === displayId) || screen.getPrimaryDisplay();

  playerWindow = new BrowserWindow({
    x: targetDisplay.bounds.x,
    y: targetDisplay.bounds.y,
    width: targetDisplay.bounds.width,
    height: targetDisplay.bounds.height,
    fullscreen: fullscreen,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true
    },
    icon: path.join(__dirname, 'assets/icons/app-icon.png'),
    title: 'Neon Strikers - Player View'
  });

  const playerUrl = app.isPackaged
    ? `file://${path.join(__dirname, 'dist/index.html')}?mode=player`
    : 'http://localhost:5173/?mode=player';

  if (app.isPackaged) {
    playerWindow.loadURL(playerUrl);
  } else {
    playerWindow.loadURL(playerUrl);
  }

  playerWindow.on('closed', () => {
    playerWindow = null;
  });

  return { success: true };
});

// State Sync Handlers
ipcMain.on('sync-action', (event, action) => {
  // If GM sends action, forward to player
  if (gmWindow && event.sender === gmWindow.webContents && playerWindow) {
    playerWindow.webContents.send('sync-action', action);
  }
});

ipcMain.on('request-initial-state', (event) => {
  // Player window requests initial state, ask GM window
  if (playerWindow && event.sender === playerWindow.webContents && gmWindow) {
    gmWindow.webContents.send('request-initial-state');
  }
});

ipcMain.on('send-initial-state', (event, state) => {
  // GM window sends initial state, forward to player
  if (gmWindow && event.sender === gmWindow.webContents && playerWindow) {
    playerWindow.webContents.send('sync-initial-state', state);
  }
});

// IPC Handlers
ipcMain.handle('load-map-data', async (event, mapName) => {
  try {
    const mapData = await loadMapData(mapName);
    return mapData;
  } catch (error) {
    console.error('Error loading map data:', error);
    throw error; // Rethrow to properly handle in renderer
  }
});

ipcMain.handle('update-settings', async (event, settings) => {
  try {
    // Handle settings update in main process
    // This could involve saving to a config file or database
    console.log('Settings updated in main process:', settings);
    return { success: true };
  } catch (error) {
    console.error('Error updating settings:', error);
    throw error; // Rethrow to properly handle in renderer
  }
});

// Import Map Handler
ipcMain.handle('import-map', async (event, { filePath, fileName, gridConfig }) => {
  try {
    const importedMapsDir = path.join(__dirname, 'public', 'assets', 'maps', 'imported');
    await fs.mkdir(importedMapsDir, { recursive: true });

    const targetPath = path.join(importedMapsDir, fileName);
    await fs.copyFile(filePath, targetPath);

    // Save grid config metadata
    const metadataPath = path.join(importedMapsDir, `${fileName}.json`);
    await fs.writeFile(metadataPath, JSON.stringify(gridConfig, null, 2));

    return { success: true, path: `/assets/maps/imported/${fileName}` };
  } catch (error) {
    console.error('Error importing map:', error);
    throw error;
  }
});

// Get Imported Maps Handler
ipcMain.handle('get-imported-maps', async () => {
  try {
    const importedMapsDir = path.join(__dirname, 'public', 'assets', 'maps', 'imported');
    try {
      await fs.access(importedMapsDir);
    } catch {
      return []; // Directory doesn't exist yet
    }

    const files = await fs.readdir(importedMapsDir);
    const maps = [];

    for (const file of files) {
      if (file.endsWith('.json')) continue; // Skip metadata files

      const filePath = path.join(importedMapsDir, file);
      const stat = await fs.stat(filePath);

      // Check for associated metadata
      let gridConfig = null;
      try {
        const metadataPath = path.join(importedMapsDir, `${file}.json`);
        const metadata = await fs.readFile(metadataPath, 'utf8');
        gridConfig = JSON.parse(metadata);
      } catch (e) {
        // No metadata or invalid, ignore
      }

      maps.push({
        name: file,
        path: `/assets/maps/imported/${file}`,
        fullPath: filePath, // For reference if needed
        type: file.match(/\.(mp4|webm)$/i) ? 'video' : 'image',
        gridConfig
      });
    }

    return maps;
  } catch (error) {
    console.error('Error getting imported maps:', error);
    throw error;
  }
});

// Music folder scanning handler
ipcMain.handle('scan-music-folder', async (event) => {
  try {
    const musicFolderPath = path.join(__dirname, 'public', 'assets', 'music');
    const musicData = await scanMusicFolder(musicFolderPath);
    return musicData;
  } catch (error) {
    console.error('Error scanning music folder:', error);
    throw error;
  }
});

// Get full file path and convert to web-accessible path
ipcMain.handle('get-file-path', async (event, filePath) => {
  try {
    console.log('[Electron] IPC get-file-path request:', filePath);
    const result = resolveToWebPath(filePath);
    console.log('[Electron] IPC get-file-path result:', result);
    return result;
  } catch (error) {
    console.error('[Electron] Error getting file path:', error);
    throw error;
  }
});

// Load JSON file from filesystem (for wall/door data from custom locations)
ipcMain.handle('load-json-file', async (event, filePath) => {
  try {
    console.log('[Electron] Loading JSON file:', filePath);

    if (!filePath) {
      console.error('[Electron] No file path provided');
      return null;
    }

    // Handle local:// URLs
    if (filePath.startsWith('local://')) {
      filePath = filePath.slice('local://'.length);
    }

    // Decode URI components (handles spaces, special chars)
    filePath = decodeURIComponent(filePath);

    // Remove leading slash if it's a Windows path (e.g., /C:/...)
    if (filePath.match(/^\/[A-Za-z]:\//)) {
      filePath = filePath.slice(1);
    }

    // Normalize and resolve the path
    const normalizedPath = path.normalize(filePath);
    const resolvedPath = path.resolve(normalizedPath);

    console.log('[Electron] Resolved JSON path:', resolvedPath);

    // Check if file exists
    try {
      await fs.access(resolvedPath);
    } catch {
      console.log('[Electron] JSON file not found:', resolvedPath);
      return null;
    }

    // Read and parse the JSON file
    const content = await fs.readFile(resolvedPath, 'utf8');
    const data = JSON.parse(content);
    console.log('[Electron] Successfully loaded JSON file');
    return data;
  } catch (error) {
    console.error('[Electron] Error loading JSON file:', error);
    return null;
  }
});

// Show open file dialog and return the selected file path
ipcMain.handle('show-open-dialog', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: options?.filters || [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      ...options
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const filePath = result.filePaths[0];
    console.log('[Electron] Selected file in dialog:', filePath);

    const webPath = resolveToWebPath(filePath);
    console.log('[Electron] Resolved dialog path to:', webPath);
    return webPath;
  } catch (error) {
    console.error('[Electron] Error showing open dialog:', error);
    return null;
  }
});

// Check if a file exists on the filesystem
ipcMain.handle('file-exists', async (event, filePath) => {
  try {
    if (!filePath) return false;

    // Handle local:// URLs
    if (filePath.startsWith('local://')) {
      filePath = filePath.slice('local://'.length);
    }

    const normalizedPath = path.normalize(filePath);
    const resolvedPath = path.resolve(normalizedPath);

    await fs.access(resolvedPath);
    return true;
  } catch {
    return false;
  }
});

// Helper function to scan music folder recursively
async function scanMusicFolder(folderPath) {
  const result = {};

  try {
    const items = await fs.readdir(folderPath);

    for (const item of items) {
      const itemPath = path.join(folderPath, item);
      const stat = await fs.stat(itemPath);

      if (stat.isDirectory()) {
        // Recursively scan subdirectories
        result[item] = await scanMusicFolder(itemPath);
      } else {
        // Check if it's an audio file
        const audioExtensions = ['.mp3', '.wav', '.ogg', '.m4a', '.flac'];
        const ext = path.extname(item).toLowerCase();
        if (audioExtensions.includes(ext)) {
          // Add the file path relative to the music folder
          result[item] = `/assets/music/${path.relative(path.join(__dirname, 'public', 'assets', 'music'), itemPath).replace(/\\/g, '/')}`;
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning folder ${folderPath}:`, error);
    // If the folder doesn't exist, return empty object
    if (error.code === 'ENOENT') {
      return {};
    }
    throw error;
  }

  return result;
}

app.whenReady().then(() => {
  // Register the local:// protocol before creating window
  registerLocalProtocol();
  console.log('[Electron] Registered local:// protocol handler');

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});