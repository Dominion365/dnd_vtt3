class SFXManager {
  constructor() {
    this.sounds = {};
    this.volume = 0.5;
    this.diceVolume = 1.0; // Separate volume for dice sounds
    this.enabled = true;
    this.loadSounds();
  }

  loadSounds() {
    this.sounds = {
      dice: {
        '1d6': '/assets/sfx/dice/Roll 1d6.wav',
        '1d8': '/assets/sfx/dice/Roll 1d8.wav',
        '1d12': '/assets/sfx/dice/Roll 1d12.wav',
        '2d4': '/assets/sfx/dice/Roll 2d4.wav',
        '2d6': '/assets/sfx/dice/Roll 2d6.wav',
        '2d8': '/assets/sfx/dice/Roll 2d8.wav',
        '2d12': '/assets/sfx/dice/Roll 2d12.wav',
        '3d4': '/assets/sfx/dice/Roll 3d4.wav',
        '3d6': '/assets/sfx/dice/Roll 3d6.wav',
        '3d8': '/assets/sfx/dice/Roll 3d8.wav',
        '3d12': '/assets/sfx/dice/Roll 3d12.wav',
        '4d4': '/assets/sfx/dice/Roll 4d4.wav',
        '4d6': '/assets/sfx/dice/Roll 4d6.wav',
        '4d8': '/assets/sfx/dice/Roll 4d8.wav',
        '4d12': '/assets/sfx/dice/Roll 4d12.wav',
        '5d6': '/assets/sfx/dice/Roll 5d6.wav',
        '5d8': '/assets/sfx/dice/Roll 5d8.wav'
      },
      combat: {
        punch: [
          '/assets/sfx/combat/punches/punch-1.mp3',
          '/assets/sfx/combat/punches/punch-2.mp3',
          '/assets/sfx/combat/punches/punch-3.mp3',
          '/assets/sfx/combat/punches/punch-4.mp3'
        ],
        hardPunch: [
          '/assets/sfx/combat/punches/hard-punch.mp3',
          '/assets/sfx/combat/punches/hard-punch-2.mp3'
        ],
        rifle: [
          '/assets/sfx/combat/single_rifle/rifle_fire.mp3',
          '/assets/sfx/combat/single_rifle/rifle_fire2.mp3',
          '/assets/sfx/combat/single_rifle/rifle_fire3.mp3'
        ],
        machineGun: [
          '/assets/sfx/combat/automatic_rifle/machine_gun_fire1.mp3',
          '/assets/sfx/combat/automatic_rifle/machine_gun_fire2.mp3',
          '/assets/sfx/combat/automatic_rifle/machine_gun_fire3.mp3'
        ],
        smg: [
          '/assets/sfx/combat/smg/smg_fire1.mp3'
        ],
        sniper: [
          '/assets/sfx/combat/snipers/sniper-rifle-firing-1.mp3',
          '/assets/sfx/combat/snipers/sniper-rifle-firing-2.mp3'
        ],
        explosion: [
          '/assets/sfx/combat/explosions/explosion_1.mp3',
          '/assets/sfx/combat/explosions/explosion_2.mp3',
          '/assets/sfx/combat/explosions/explosion_3.mp3',
          '/assets/sfx/combat/explosions/explosion_4.mp3'
        ],
        reloadPistol: [
          '/assets/sfx/combat/reload_pistol/reload_pistol1.mp3',
          '/assets/sfx/combat/reload_pistol/reload_pistol2.mp3'
        ],
        reloadRifle: [
          '/assets/sfx/combat/reload_rifle/mag_reload.mp3',
          '/assets/sfx/combat/reload_rifle/mag_reload2.mp3'
        ],
        reloadShotgun: [
          '/assets/sfx/combat/reload_shotgun/shotgun_reload.mp3',
          '/assets/sfx/combat/reload_shotgun/shotgun_reload2.mp3'
        ]
      }
    };
  }

  play(category, soundKey, options = {}) {
    if (!this.enabled) return;

    const { randomize = true, loop = false, volumeOverride } = options;
    let soundPath;

    if (category === 'dice') {
      soundPath = this.sounds.dice[soundKey];
      if (!soundPath) {
        soundPath = this.sounds.dice['2d6'];
      }
    } else if (category === 'combat') {
      const soundArray = this.sounds.combat[soundKey];
      if (!soundArray) return;
      
      if (randomize && Array.isArray(soundArray)) {
        soundPath = soundArray[Math.floor(Math.random() * soundArray.length)];
      } else {
        soundPath = Array.isArray(soundArray) ? soundArray[0] : soundArray;
      }
    }

    if (!soundPath) return;

    try {
      const audio = new Audio(soundPath);
      // Use dice volume for dice sounds, regular volume for others
      const effectiveVolume = category === 'dice' ? this.diceVolume : this.volume;
      audio.volume = volumeOverride !== undefined ? volumeOverride : effectiveVolume;
      audio.loop = loop;
      
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.warn('SFX playback failed:', error);
        });
      }

      return audio;
    } catch (error) {
      console.error('Error playing sound:', error);
    }
  }

  playDice(notation) {
    if (!this.enabled) return;

    const match = notation.match(/^(\d+)d(\d+)/i);
    if (!match) return this.play('dice', '2d6');

    const count = parseInt(match[1]);
    const sides = parseInt(match[2]);
    const key = `${count}d${sides}`;

    return this.play('dice', key);
  }

  playCombat(type, options = {}) {
    return this.play('combat', type, options);
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  setDiceVolume(volume) {
    this.diceVolume = Math.max(0, Math.min(1, volume));
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  getVolume() {
    return this.volume;
  }

  getDiceVolume() {
    return this.diceVolume;
  }

  isEnabled() {
    return this.enabled;
  }
}

const sfxManager = new SFXManager();
export default sfxManager;