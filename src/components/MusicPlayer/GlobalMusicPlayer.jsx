import React, { useRef, useEffect, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { useMusicScanner, flattenMusicTracks } from '../../utils/musicScanner';

/**
 * GlobalMusicPlayer
 * 
 * A hidden component that manages the single audio element for the application.
 * It listens to GameContext state changes and controls playback accordingly.
 */
const GlobalMusicPlayer = () => {
  const { state, updateMusicPlayerState } = useGame();
  const audioRef = useRef(null);
  const fadeIntervalRef = useRef(null);
  const targetVolumeRef = useRef(state.settings.musicVolume);
  const audioInitializedRef = useRef(false);
  
  const { musicData, loading, error } = useMusicScanner();
  const { currentTrackIndex, shuffledTracks, isPlaying, currentFolder } = state.musicPlayerState;

  // Initialize audio ref in context if not set
  useEffect(() => {
    if (audioRef.current && !audioInitializedRef.current) {
      // We only need to set this once
      // We can't easily update state here without potentially causing render loops if not careful
      // But useSharedMusicPlayer might need it if we keep the direct access pattern.
      // Ideally, we move away from direct access, but for backward compat with the hook structure:
      updateMusicPlayerState({ audioRef: audioRef.current });
      audioInitializedRef.current = true;
    }
  }, [updateMusicPlayerState]);

  // Handle track list updates
  useEffect(() => {
    if (!loading && !error && shuffledTracks.length === 0) {
      // Initial load or folder change handled by the hook/UI components usually
      // But we can ensure we have tracks if needed.
      // Actually, the hook handles 'shuffling' on folder change. 
      // We just need to react to shuffledTracks changes.
    }
  }, [loading, error, shuffledTracks.length]);

  // Handle playback logic
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || shuffledTracks.length === 0) return;

    // Check if we need to change source
    const currentSrc = audio.src;
    const targetSrc = window.location.origin + shuffledTracks[currentTrackIndex];
    
    // Note: audio.src resolves to full URL, shuffledTracks usually has relative path
    // Simple check: if the end matches.
    // Better: just check if index changed?
    // We rely on `currentTrackIndex` change triggering this effect.
    
    const trackChanged = !currentSrc.endsWith(shuffledTracks[currentTrackIndex]);
    
    if (trackChanged) {
      audio.src = shuffledTracks[currentTrackIndex];
      audio.volume = state.settings.musicVolume;
      if (isPlaying) {
        audio.play().catch(err => console.warn('Playback prevented:', err));
      }
    } else {
      // Track didn't change, but maybe isPlaying did
      if (isPlaying && audio.paused) {
        fadeIn(audio);
        audio.play().catch(err => console.warn('Playback prevented:', err));
      } else if (!isPlaying && !audio.paused) {
        fadeOut(audio, () => {
            audio.pause();
        });
      }
    }
  }, [currentTrackIndex, shuffledTracks, isPlaying]);

  // Handle volume changes
  useEffect(() => {
    targetVolumeRef.current = state.settings.musicVolume;
    if (audioRef.current && !fadeIntervalRef.current) {
      audioRef.current.volume = state.settings.musicVolume;
    }
  }, [state.settings.musicVolume]);

  const handleTrackEnd = () => {
    const nextIndex = (currentTrackIndex + 1) % shuffledTracks.length;
    updateMusicPlayerState({ currentTrackIndex: nextIndex });
  };

  const fadeOut = (audio, callback) => {
    const fadeDuration = 500;
    const fadeSteps = 20;
    const stepDuration = fadeDuration / fadeSteps;
    const volumeStep = audio.volume / fadeSteps;
    
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    
    let step = 0;
    fadeIntervalRef.current = setInterval(() => {
      step++;
      const newVolume = Math.max(0, audio.volume - volumeStep);
      audio.volume = newVolume;
      
      if (step >= fadeSteps || newVolume <= 0) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        if (callback) callback();
      }
    }, stepDuration);
  };
  
  const fadeIn = (audio) => {
    const fadeDuration = 300;
    const fadeSteps = 15;
    const stepDuration = fadeDuration / fadeSteps;
    const targetVolume = targetVolumeRef.current;
    const volumeStep = targetVolume / fadeSteps;
    
    audio.volume = 0;
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    
    let step = 0;
    fadeIntervalRef.current = setInterval(() => {
      step++;
      const newVolume = Math.min(targetVolume, audio.volume + volumeStep);
      audio.volume = newVolume;
      
      if (step >= fadeSteps || newVolume >= targetVolume) {
        clearInterval(fadeIntervalRef.current);
        fadeIntervalRef.current = null;
        audio.volume = targetVolume;
      }
    }, stepDuration);
  };

  return (
    <audio
      ref={audioRef}
      onEnded={handleTrackEnd}
      style={{ display: 'none' }}
    />
  );
};

export default GlobalMusicPlayer;
