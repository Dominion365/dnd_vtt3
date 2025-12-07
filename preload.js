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
  
  // Settings-related IPC calls
 updateSettings: async (settings) => {
    try {
      return await ipcRenderer.invoke('update-settings', settings);
    } catch (error) {
      console.error('Error updating settings via IPC:', error);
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
  }
});