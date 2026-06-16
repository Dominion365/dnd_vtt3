const { contextBridge, ipcRenderer } = require('electron');

// Expose limited IPC functionality to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Map-related IPC calls
  loadMapData: async (mapName) => {
    try {
      return await ipcRenderer.invoke('load-map-data', mapName);
    } catch (error) {
      console.error('Error loading map data via IPC:', error);
      throw error;
    }
  },

  // Player Mode / Multi-display IPC calls
  getDisplays: async () => {
    try {
      return await ipcRenderer.invoke('get-displays');
    } catch (error) {
      console.error('Error getting displays via IPC:', error);
      throw error;
    }
  },

  launchPlayerWindow: async (options) => {
    try {
      return await ipcRenderer.invoke('launch-player-window', options);
    } catch (error) {
      console.error('Error launching player window via IPC:', error);
      throw error;
    }
  },

  // State Sync for Player Mode
  sendSyncAction: (action) => ipcRenderer.send('sync-action', action),
  onSyncAction: (callback) => {
    const subscription = (event, action) => callback(action);
    ipcRenderer.on('sync-action', subscription);
    return () => ipcRenderer.removeListener('sync-action', subscription);
  },

  requestInitialState: () => ipcRenderer.send('request-initial-state'),
  onRequestInitialState: (callback) => {
    const subscription = () => callback();
    ipcRenderer.on('request-initial-state', subscription);
    return () => ipcRenderer.removeListener('request-initial-state', subscription);
  },

  sendInitialState: (state) => ipcRenderer.send('send-initial-state', state),
  onSyncInitialState: (callback) => {
    const subscription = (event, state) => callback(state);
    ipcRenderer.on('sync-initial-state', subscription);
    return () => ipcRenderer.removeListener('sync-initial-state', subscription);
  },

  // Settings-related IPC calls
  updateSettings: async (settings) => {
    try {
      return await ipcRenderer.invoke('update-settings', settings);
    } catch (error) {
      console.error('Error updating settings via IPC:', error);
      throw error;
    }
  },

  // Import Map IPC calls
  importMap: async (mapData) => {
    try {
      return await ipcRenderer.invoke('import-map', mapData);
    } catch (error) {
      console.error('Error importing map via IPC:', error);
      throw error;
    }
  },

  getImportedMaps: async () => {
    try {
      return await ipcRenderer.invoke('get-imported-maps');
    } catch (error) {
      console.error('Error getting imported maps via IPC:', error);
      throw error;
    }
  },

  // Music scanning IPC calls
  scanMusicFolder: async () => {
    try {
      return await ipcRenderer.invoke('scan-music-folder');
    } catch (error) {
      console.error('Error scanning music folder via IPC:', error);
      throw error;
    }
  },

  // Other potential IPC calls
  onSettingsUpdate: (callback) => {
    ipcRenderer.on('settings-updated', (event, settings) => callback(settings));
  },

  // Generic message handlers
  sendMessage: (channel, data) => {
    ipcRenderer.send(channel, data);
  },

  invokeMessage: async (channel, data) => {
    return await ipcRenderer.invoke(channel, data);
  },

  onMessage: (channel, callback) => {
    const subscription = (event, ...args) => callback(...args);
    ipcRenderer.on(channel, subscription);
    return () => ipcRenderer.removeListener(channel, subscription);
  },

  // Get full file path from file object (needed for building entry zones)
  getFilePath: async (file) => {
    try {
      return await ipcRenderer.invoke('get-file-path', file);
    } catch (error) {
      console.error('Error getting file path via IPC:', error);
      throw error;
    }
  },

  // Load JSON file from filesystem (for wall/door data from custom locations)
  loadJsonFile: async (filePath) => {
    try {
      return await ipcRenderer.invoke('load-json-file', filePath);
    } catch (error) {
      console.error('Error loading JSON file via IPC:', error);
      return null;
    }
  },

  // Check if a file exists on the filesystem
  fileExists: async (filePath) => {
    try {
      return await ipcRenderer.invoke('file-exists', filePath);
    } catch (error) {
      console.error('Error checking file existence via IPC:', error);
      return false;
    }
  },

  // Helper to check if we're running in Electron
  isElectron: true,

  // Show native file open dialog
  showOpenDialog: async (options) => {
    try {
      return await ipcRenderer.invoke('show-open-dialog', options);
    } catch (error) {
      console.error('Error showing open dialog via IPC:', error);
      return null;
    }
  }
});
