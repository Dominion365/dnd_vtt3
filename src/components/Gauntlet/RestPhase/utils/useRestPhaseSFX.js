/**
 * useRestPhaseSFX.js - React hook for rest phase sound effects
 * 
 * Provides a convenient hook interface for playing sounds in React components.
 * Automatically initializes the audio context on first user interaction.
 */

import { useCallback, useEffect, useRef } from 'react';
import restPhaseSFX from './RestPhaseSFX';

/**
 * Hook for using rest phase sound effects
 * @param {Object} options - Hook options
 * @param {boolean} options.enabled - Whether sounds are enabled (default: true)
 * @param {number} options.volume - Volume level 0-1 (default: 0.4)
 * @returns {Object} Sound effect functions
 */
const useRestPhaseSFX = (options = {}) => {
  const { enabled = true, volume = 0.4 } = options;
  const initialized = useRef(false);
  
  // Initialize audio context on first user interaction
  useEffect(() => {
    const handleInteraction = () => {
      if (!initialized.current) {
        restPhaseSFX.init();
        initialized.current = true;
      }
    };
    
    // Listen for first user interaction
    window.addEventListener('click', handleInteraction, { once: true });
    window.addEventListener('touchstart', handleInteraction, { once: true });
    window.addEventListener('keydown', handleInteraction, { once: true });
    
    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, []);
  
  // Update settings when options change
  useEffect(() => {
    restPhaseSFX.setEnabled(enabled);
    restPhaseSFX.setVolume(volume);
  }, [enabled, volume]);
  
  // UI Sounds
  const playOpen = useCallback(() => restPhaseSFX.playOpen(), []);
  const playClose = useCallback(() => restPhaseSFX.playClose(), []);
  const playClick = useCallback(() => restPhaseSFX.playClick(), []);
  const playHover = useCallback(() => restPhaseSFX.playHover(), []);
  const playSuccess = useCallback(() => restPhaseSFX.playSuccess(), []);
  const playError = useCallback(() => restPhaseSFX.playError(), []);
  const playNotification = useCallback(() => restPhaseSFX.playNotification(), []);
  const playPurchase = useCallback(() => restPhaseSFX.playPurchase(), []);
  const playSell = useCallback(() => restPhaseSFX.playSell(), []);
  
  // Activity Sounds
  const playDiceRoll = useCallback(() => restPhaseSFX.playDiceRoll(), []);
  const playCoinFlip = useCallback(() => restPhaseSFX.playCoinFlip(), []);
  const playGoldGain = useCallback(() => restPhaseSFX.playGoldGain(), []);
  const playGoldLose = useCallback(() => restPhaseSFX.playGoldLose(), []);
  const playHaggleSuccess = useCallback(() => restPhaseSFX.playHaggleSuccess(), []);
  const playHaggleFail = useCallback(() => restPhaseSFX.playHaggleFail(), []);
  const playEncounter = useCallback(() => restPhaseSFX.playEncounter(), []);
  const playMissionAccept = useCallback(() => restPhaseSFX.playMissionAccept(), []);
  const playGiftGiven = useCallback(() => restPhaseSFX.playGiftGiven(), []);
  const playPerformanceStart = useCallback(() => restPhaseSFX.playPerformanceStart(), []);
  const playPerformanceSuccess = useCallback(() => restPhaseSFX.playPerformanceSuccess(), []);
  const playPerformanceFail = useCallback(() => restPhaseSFX.playPerformanceFail(), []);
  const playBarFightStart = useCallback(() => restPhaseSFX.playBarFightStart(), []);
  const playBarFightHit = useCallback(() => restPhaseSFX.playBarFightHit(), []);
  const playBarFightWin = useCallback(() => restPhaseSFX.playBarFightWin(), []);
  const playBarFightLose = useCallback(() => restPhaseSFX.playBarFightLose(), []);
  
  return {
    // UI Sounds
    playOpen,
    playClose,
    playClick,
    playHover,
    playSuccess,
    playError,
    playNotification,
    playPurchase,
    playSell,
    
    // Activity Sounds
    playDiceRoll,
    playCoinFlip,
    playGoldGain,
    playGoldLose,
    playHaggleSuccess,
    playHaggleFail,
    playEncounter,
    playMissionAccept,
    playGiftGiven,
    playPerformanceStart,
    playPerformanceSuccess,
    playPerformanceFail,
    playBarFightStart,
    playBarFightHit,
    playBarFightWin,
    playBarFightLose,
    
    // Settings
    setVolume: (v) => restPhaseSFX.setVolume(v),
    setEnabled: (e) => restPhaseSFX.setEnabled(e)
  };
};

export default useRestPhaseSFX;
