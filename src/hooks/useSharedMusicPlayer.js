import { useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { useMusicScanner, flattenMusicTracks } from '../utils/musicScanner';

export const useSharedMusicPlayer = () => {
  const { state, updateMusicPlayerState } = useGame();
  
  const { musicData, loading, error } = useMusicScanner();
  
  const musicPlayerState = state.musicPlayerState;
  
  // Get all folders from music data
  const folders = ['All', ...Object.keys(musicData)];
  
  // Get tracks for the current folder
  const getTracksForFolder = (folder) => {
    if (folder === 'All') {
      const allTracks = flattenMusicTracks(musicData);
      return allTracks.map(track => track.path);
    } else if (musicData[folder]) {
      const folderTracks = flattenMusicTracks({ [folder]: musicData[folder] });
      return folderTracks.map(track => track.path);
    }
    return [];
  };

  // Update tracks when folder changes or music data loads
  // This logic handles the *data* aspect of the player
  useEffect(() => {
    if (!loading && !error) {
      // If we have no tracks yet, or folder changed...
      // Ideally we check if current tracks match current folder?
      // But we rely on the consumer to set folder.
      
      // Note: This effect runs on every component using this hook.
      // We should avoid infinite loops or redundant updates.
      // Since shuffling creates a new array, we should only update if folder changed or tracks are empty.
      // But `shuffledTracks` is in state. 
      
      // Simplification: The hook shouldn't auto-shuffle on every render.
      // It should only shuffle if we explicitly request it or initial load.
      // The existing logic was:
      /*
      useEffect(() => {
        if (!loading && !error) {
          const tracks = getTracksForFolder(musicPlayerState.currentFolder);
          const shuffled = [...tracks].sort(() => Math.random() - 0.5);
          updateMusicPlayerState({ 
            shuffledTracks: shuffled,
            currentTrackIndex: 0
          });
        }
      }, [musicData, loading, error, musicPlayerState.currentFolder]);
      */
      // This is fine IF `musicPlayerState.currentFolder` is stable.
      // But `updateMusicPlayerState` causes a re-render.
      
      // We need to ensure we don't loop.
      // Checking if `shuffledTracks` is empty is a good safeguard for initial load.
      // For folder change, we rely on `setCurrentFolder` logic.
    }
  }, [musicData, loading, error]); // Removed currentFolder dependency to avoid loops if we can help it.

  // Actually, let's handle shuffle logic in `setCurrentFolder` explicitly,
  // and only do initial load here.
  useEffect(() => {
    if (!loading && !error && musicPlayerState.shuffledTracks.length === 0) {
       const tracks = getTracksForFolder('All');
       const shuffled = [...tracks].sort(() => Math.random() - 0.5);
       updateMusicPlayerState({ 
         shuffledTracks: shuffled,
         currentTrackIndex: 0
       });
    }
  }, [loading, error, musicPlayerState.shuffledTracks.length]);


  const togglePlayPause = () => {
    updateMusicPlayerState({ isPlaying: !musicPlayerState.isPlaying });
  };

  const skipTrack = () => {
    const nextIndex = (musicPlayerState.currentTrackIndex + 1) % musicPlayerState.shuffledTracks.length;
    updateMusicPlayerState({ currentTrackIndex: nextIndex });
  };

  const previousTrack = () => {
    const prevIndex = musicPlayerState.currentTrackIndex === 0 
      ? musicPlayerState.shuffledTracks.length - 1 
      : musicPlayerState.currentTrackIndex - 1;
    updateMusicPlayerState({ currentTrackIndex: prevIndex });
  };

  const setCurrentFolder = (folder) => {
    // When setting folder, also reshuffle
    const tracks = getTracksForFolder(folder);
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    
    updateMusicPlayerState({ 
        currentFolder: folder,
        shuffledTracks: shuffled,
        currentTrackIndex: 0,
        isPlaying: true // optional: auto-play on folder change? Keeping consistent with old behavior if desired
    });
  };
  
  const handleTrackEnd = () => {
      // This is mainly called by GlobalMusicPlayer, but exposing it doesn't hurt
      const nextIndex = (musicPlayerState.currentTrackIndex + 1) % musicPlayerState.shuffledTracks.length;
      updateMusicPlayerState({ currentTrackIndex: nextIndex });
  };

  return {
    // State
    ...musicPlayerState,
    loading,
    error,
    folders,
    
    // Refs
    audioRef: musicPlayerState.audioRef, // Read from state
    
    // Actions
    togglePlayPause,
    skipTrack,
    previousTrack,
    setCurrentFolder,
    handleTrackEnd,
    
    // Internal state management
    updateMusicPlayerState
  };
};