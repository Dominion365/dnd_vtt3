import React, { useRef, useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useMusicScanner, flattenMusicTracks } from '../../utils/musicScanner';
import './MusicPlayer.css';

const MusicPlayer = () => {
  const { state } = useGame();
  const audioRef = useRef(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [shuffledTracks, setShuffledTracks] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFolder, setCurrentFolder] = useState('All');
  const fadeIntervalRef = useRef(null);
  const targetVolumeRef = useRef(state.settings.musicVolume);
  
  // Use the music scanner hook to get dynamic music data
  const { musicData, loading, error } = useMusicScanner();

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

  useEffect(() => {
    if (!loading && !error) {
      const tracks = getTracksForFolder(currentFolder);
      const shuffled = [...tracks].sort(() => Math.random() - 0.5);
      setShuffledTracks(shuffled);
      // Reset to first track when changing folders
      setCurrentTrackIndex(0);
    }
  }, [musicData, loading, error, currentFolder]);

  useEffect(() => {
    if (audioRef.current && shuffledTracks.length > 0) {
      const wasPlaying = !audioRef.current.paused;
      const currentTime = audioRef.current.currentTime || 0;
      
      audioRef.current.src = shuffledTracks[currentTrackIndex];
      audioRef.current.volume = state.settings.musicVolume;
      
      if (wasPlaying || isPlaying) {
        audioRef.current.play().catch(err => console.log('Playback prevented:', err));
      }
    }
  }, [currentTrackIndex, shuffledTracks]);

  useEffect(() => {
    targetVolumeRef.current = state.settings.musicVolume;
    if (audioRef.current && !fadeIntervalRef.current) {
      audioRef.current.volume = state.settings.musicVolume;
    }
  }, [state.settings.musicVolume]);

  const handleTrackEnd = () => {
    const nextIndex = (currentTrackIndex + 1) % shuffledTracks.length;
    setCurrentTrackIndex(nextIndex);
  };

  const fadeOut = (callback) => {
    if (!audioRef.current) return;
    
    const fadeDuration = 500; // 500ms fade
    const fadeSteps = 20;
    const stepDuration = fadeDuration / fadeSteps;
    const volumeStep = audioRef.current.volume / fadeSteps;
    
    let step = 0;
    
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
    }
    
    fadeIntervalRef.current = setInterval(() => {
      if (!audioRef.current) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        return;
      }
      
      step++;
      const newVolume = Math.max(0, audioRef.current.volume - volumeStep);
      audioRef.current.volume = newVolume;
      
      if (step >= fadeSteps || newVolume <= 0) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        audioRef.current.volume = 0;
        if (callback) callback();
      }
    }, stepDuration);
  };
  
  const fadeIn = () => {
    if (!audioRef.current) return;
    
    const fadeDuration = 300; // 300ms fade in (faster than fade out)
    const fadeSteps = 15;
    const stepDuration = fadeDuration / fadeSteps;
    const targetVolume = targetVolumeRef.current;
    const volumeStep = targetVolume / fadeSteps;
    
    let step = 0;
    audioRef.current.volume = 0;
    
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
    }
    
    fadeIntervalRef.current = setInterval(() => {
      if (!audioRef.current) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        return;
      }
      
      step++;
      const newVolume = Math.min(targetVolume, audioRef.current.volume + volumeStep);
      audioRef.current.volume = newVolume;
      
      if (step >= fadeSteps || newVolume >= targetVolume) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        audioRef.current.volume = targetVolume;
      }
    }, stepDuration);
  };

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        // Fade out before pausing
        fadeOut(() => {
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.volume = targetVolumeRef.current;
          }
          setIsPlaying(false);
        });
      } else {
        // Play and fade in
        audioRef.current.play().catch(err => console.log('Playback prevented:', err));
        fadeIn();
        setIsPlaying(true);
      }
    }
  };

  const skipTrack = () => {
    const nextIndex = (currentTrackIndex + 1) % shuffledTracks.length;
    setCurrentTrackIndex(nextIndex);
  };

  const previousTrack = () => {
    const prevIndex = currentTrackIndex === 0 ? shuffledTracks.length - 1 : currentTrackIndex - 1;
    setCurrentTrackIndex(prevIndex);
  };

  if (loading) {
    return (
      <div className="music-player">
        <div className="music-controls">Loading music...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="music-player">
        <div className="music-controls">Error loading music: {error.message}</div>
      </div>
    );
  }

  return (
    <div className="music-player">
      <audio
        ref={audioRef}
        onEnded={handleTrackEnd}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <div className="folder-selector">
        <select
          value={currentFolder}
          onChange={(e) => setCurrentFolder(e.target.value)}
          className="folder-dropdown"
        >
          {folders.map(folder => (
            <option key={folder} value={folder}>{folder}</option>
          ))}
        </select>
      </div>
      <div className="music-controls">
        <button onClick={previousTrack} title="Previous Track">⏮</button>
        <button onClick={togglePlayPause} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? '⏸' : '▶'}
        </button>
        <button onClick={skipTrack} title="Next Track">⏭</button>
      </div>
      <div className="track-info">
        Track {currentTrackIndex + 1} of {shuffledTracks.length} ({currentFolder} folder)
      </div>
    </div>
  );
};

export default MusicPlayer;