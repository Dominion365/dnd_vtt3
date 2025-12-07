const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const { loadMapData } = require('./src/utils/mapLoader');

function createWindow() {
  const win = new BrowserWindow({
    width: 1920,
    height: 1080,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets/icons/app-icon.png'),
    title: 'Neon Strikers'
  });

  // In production, load the built files
  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, 'dist/index.html'));
  } else {
    // In development, load from Vite dev server
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  }
}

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