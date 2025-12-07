import { useState, useEffect } from 'react';

// Function to scan music folder using Electron API
export const scanMusicFolder = async () => {
  if (window.electronAPI && typeof window.electronAPI.scanMusicFolder === 'function') {
    try {
      const musicData = await window.electronAPI.scanMusicFolder();
      return musicData;
    } catch (error) {
      console.error('Error scanning music folder:', error);
      // Fallback to static music tracks if scanning fails
      return {
        'Orchestral': {
          'epic_sweep.mp3': '/assets/music/Orchestral/epic_sweep.mp3',
          'grand_finale.mp3': '/assets/music/Orchestral/grand_finale.mp3',
          'smooth_clue.mp3': '/assets/music/Orchestral/smooth_clue.mp3',
          'somber_short_1.mp3': '/assets/music/Orchestral/somber_short_1.mp3',
          'upbeat_1.mp3': '/assets/music/Orchestral/upbeat_1.mp3'
        }
      };
    }
  } else {
    // Silently use fallback music tracks when Electron API is not available (normal in web mode)
    // Fallback for web development
    return {
      'Orchestral': {
        'epic_sweep.mp3': '/assets/music/Orchestral/epic_sweep.mp3',
        'grand_finale.mp3': '/assets/music/Orchestral/grand_finale.mp3',
        'smooth_clue.mp3': '/assets/music/Orchestral/smooth_clue.mp3',
        'somber_short_1.mp3': '/assets/music/Orchestral/somber_short_1.mp3',
        'upbeat_1.mp3': '/assets/music/Orchestral/upbeat_1.mp3'
      }
    };
  }
};

// Hook to scan music folder on component mount
export const useMusicScanner = () => {
  const [musicData, setMusicData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadMusicData = async () => {
      try {
        setLoading(true);
        const data = await scanMusicFolder();
        setMusicData(data);
        setError(null);
      } catch (err) {
        console.error('Failed to load music data:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    loadMusicData();
  }, []);

  return { musicData, loading, error };
};

// Function to flatten the music data structure into a list of tracks
export const flattenMusicTracks = (musicData) => {
  const tracks = [];
  
  const extractTracks = (data, parentFolder = '') => {
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        // This is a file path
        tracks.push({
          path: value,
          name: key,
          folder: parentFolder
        });
      } else if (typeof value === 'object') {
        // This is a subfolder, recurse into it
        extractTracks(value, parentFolder ? `${parentFolder}/${key}` : key);
      }
    }
  };
  
  extractTracks(musicData);
  return tracks;
};

// Function to get folder names from music data
export const getFolderNames = (musicData) => {
  return Object.keys(musicData);
};