/**
 * RestPhaseSFX.js - Sound effects system for the Rest Phase
 * 
 * Extends the base sfxManager with rest-phase specific sounds for
 * UI interactions, activities, and ambient sounds.
 */

class RestPhaseSFX {
  constructor() {
    this.enabled = true;
    this.volume = 0.4;
    this.ambientVolume = 0.2;
    this.currentAmbient = null;
    this.audioCache = new Map();
    
    // Sound definitions (using Web Audio API compatible approach)
    this.sounds = {
      ui: {
        open: { frequency: 440, type: 'sine', duration: 0.1, ramp: true },
        close: { frequency: 330, type: 'sine', duration: 0.1, ramp: true },
        click: { frequency: 600, type: 'square', duration: 0.05 },
        hover: { frequency: 800, type: 'sine', duration: 0.03, volume: 0.2 },
        success: { frequency: 523, type: 'sine', duration: 0.15, sequence: [523, 659, 784] },
        error: { frequency: 200, type: 'square', duration: 0.2 },
        notification: { frequency: 880, type: 'sine', duration: 0.1, sequence: [880, 1100] },
        purchase: { frequency: 440, type: 'sine', duration: 0.2, sequence: [440, 550, 660] },
        sell: { frequency: 660, type: 'sine', duration: 0.15, sequence: [660, 550, 440] }
      },
      activities: {
        diceRoll: { frequency: 200, type: 'noise', duration: 0.3 },
        coinFlip: { frequency: 1200, type: 'sine', duration: 0.1 },
        goldGain: { frequency: 587, type: 'sine', duration: 0.2, sequence: [587, 740, 880] },
        goldLose: { frequency: 440, type: 'sine', duration: 0.3, sequence: [440, 330, 220] },
        haggleSuccess: { frequency: 523, type: 'triangle', duration: 0.3, sequence: [523, 659, 784, 1047] },
        haggleFail: { frequency: 294, type: 'sawtooth', duration: 0.4 },
        encounter: { frequency: 150, type: 'sawtooth', duration: 0.5 },
        missionAccept: { frequency: 392, type: 'sine', duration: 0.3, sequence: [392, 494, 587] },
        giftGiven: { frequency: 523, type: 'sine', duration: 0.4, sequence: [523, 587, 659, 784] },
        performanceStart: { frequency: 294, type: 'sine', duration: 0.2 },
        performanceSuccess: { frequency: 392, type: 'sine', duration: 0.5, sequence: [392, 494, 587, 784] },
        performanceFail: { frequency: 220, type: 'sine', duration: 0.4 },
        barFightStart: { frequency: 150, type: 'square', duration: 0.3 },
        barFightHit: { frequency: 100, type: 'noise', duration: 0.15 },
        barFightWin: { frequency: 294, type: 'sine', duration: 0.4, sequence: [294, 370, 440, 587] },
        barFightLose: { frequency: 220, type: 'sawtooth', duration: 0.5 }
      },
      ambient: {
        tavern: { type: 'ambient', loop: true },
        market: { type: 'ambient', loop: true },
        arena: { type: 'ambient', loop: true }
      }
    };
    
    // Initialize Web Audio API context
    this.audioContext = null;
  }
  
  /**
   * Initialize the audio context (must be called after user interaction)
   */
  init() {
    if (!this.audioContext) {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        console.warn('Web Audio API not supported:', e);
        this.enabled = false;
      }
    }
    return this;
  }
  
  /**
   * Ensure audio context is ready
   */
  ensureContext() {
    if (!this.audioContext) {
      this.init();
    }
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }
  
  /**
   * Create a noise buffer for noise-based sounds
   */
  createNoiseBuffer(duration) {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    return buffer;
  }
  
  /**
   * Play a synthesized sound effect
   */
  playSound(category, soundName) {
    if (!this.enabled) return;
    
    const ctx = this.ensureContext();
    if (!ctx) return;
    
    const soundDef = this.sounds[category]?.[soundName];
    if (!soundDef) {
      console.warn(`Sound not found: ${category}/${soundName}`);
      return;
    }
    
    try {
      if (soundDef.type === 'noise') {
        this.playNoise(soundDef);
      } else if (soundDef.sequence) {
        this.playSequence(soundDef);
      } else {
        this.playTone(soundDef);
      }
    } catch (e) {
      console.warn('Error playing sound:', e);
    }
  }
  
  /**
   * Play a single tone
   */
  playTone(soundDef) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.type = soundDef.type || 'sine';
    oscillator.frequency.setValueAtTime(soundDef.frequency, ctx.currentTime);
    
    const volume = (soundDef.volume || 1) * this.volume;
    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    
    if (soundDef.ramp) {
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + soundDef.duration);
    } else {
      gainNode.gain.setValueAtTime(volume, ctx.currentTime);
      gainNode.gain.setValueAtTime(0, ctx.currentTime + soundDef.duration);
    }
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + soundDef.duration);
  }
  
  /**
   * Play a sequence of tones
   */
  playSequence(soundDef) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    
    const noteLength = soundDef.duration / soundDef.sequence.length;
    
    soundDef.sequence.forEach((freq, index) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.type = soundDef.type || 'sine';
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
      
      const volume = this.volume;
      const startTime = ctx.currentTime + (index * noteLength);
      
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + noteLength);
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.start(startTime);
      oscillator.stop(startTime + noteLength);
    });
  }
  
  /**
   * Play a noise-based sound
   */
  playNoise(soundDef) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    
    const buffer = this.createNoiseBuffer(soundDef.duration);
    if (!buffer) return;
    
    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(soundDef.frequency || 1000, ctx.currentTime);
    
    gainNode.gain.setValueAtTime(this.volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + soundDef.duration);
    
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    source.start(ctx.currentTime);
    source.stop(ctx.currentTime + soundDef.duration);
  }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // UI SOUNDS
  // ═══════════════════════════════════════════════════════════════════════════
  
  playOpen() { this.playSound('ui', 'open'); }
  playClose() { this.playSound('ui', 'close'); }
  playClick() { this.playSound('ui', 'click'); }
  playHover() { this.playSound('ui', 'hover'); }
  playSuccess() { this.playSound('ui', 'success'); }
  playError() { this.playSound('ui', 'error'); }
  playNotification() { this.playSound('ui', 'notification'); }
  playPurchase() { this.playSound('ui', 'purchase'); }
  playSell() { this.playSound('ui', 'sell'); }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // ACTIVITY SOUNDS
  // ═══════════════════════════════════════════════════════════════════════════
  
  playDiceRoll() { this.playSound('activities', 'diceRoll'); }
  playCoinFlip() { this.playSound('activities', 'coinFlip'); }
  playGoldGain() { this.playSound('activities', 'goldGain'); }
  playGoldLose() { this.playSound('activities', 'goldLose'); }
  playHaggleSuccess() { this.playSound('activities', 'haggleSuccess'); }
  playHaggleFail() { this.playSound('activities', 'haggleFail'); }
  playEncounter() { this.playSound('activities', 'encounter'); }
  playMissionAccept() { this.playSound('activities', 'missionAccept'); }
  playGiftGiven() { this.playSound('activities', 'giftGiven'); }
  playPerformanceStart() { this.playSound('activities', 'performanceStart'); }
  playPerformanceSuccess() { this.playSound('activities', 'performanceSuccess'); }
  playPerformanceFail() { this.playSound('activities', 'performanceFail'); }
  playBarFightStart() { this.playSound('activities', 'barFightStart'); }
  playBarFightHit() { this.playSound('activities', 'barFightHit'); }
  playBarFightWin() { this.playSound('activities', 'barFightWin'); }
  playBarFightLose() { this.playSound('activities', 'barFightLose'); }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // SETTINGS
  // ═══════════════════════════════════════════════════════════════════════════
  
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
  }
  
  setAmbientVolume(volume) {
    this.ambientVolume = Math.max(0, Math.min(1, volume));
  }
  
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled && this.currentAmbient) {
      this.stopAmbient();
    }
  }
  
  stopAmbient() {
    if (this.currentAmbient) {
      this.currentAmbient.stop();
      this.currentAmbient = null;
    }
  }
  
  /**
   * Cleanup resources
   */
  dispose() {
    this.stopAmbient();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

// Singleton instance
const restPhaseSFX = new RestPhaseSFX();
export default restPhaseSFX;

// Named export for hook usage
export { RestPhaseSFX };
