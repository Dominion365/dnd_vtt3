/**
 * Dummy Token Manager - IR Touchscreen-based Physical Miniature Tracking
 * Manages touch-based token creation, animation, and lifecycle
 */

export class DummyTokenManager {
  constructor() {
    this.activeTokens = new Map();
    this.activationTimers = new Map();
    this.deactivationTimers = new Map();
    this.animationFrameIds = new Map();
    this.availableSlots = [];
    
    this.config = {
      maxTokens: 6,
      activationDelay: 1500,
      activationDuration: 1500,
      deactivationDelay: 1500,
      deactivationDuration: 1500,
      maxVisionRadius: 15,
      colors: ['#00FFFF', '#FF00FF', '#FFA500', '#00FF00', '#FDF500', '#D1C5C0'],
      priorities: [1, 2, 3, 4, 5, 6],
      enabledColors: [true, true, true, true, false, false]
    };
    
    this.initializeAvailableSlots();
  }

  handleTouchStart(touchId, gridX, gridY) {
    if (this.activeTokens.has(touchId)) {
      const token = this.activeTokens.get(touchId);
      // Only cancel deactivation if token is actually deactivating or fully active
      if (token.state === 'deactivating' || (token.state === 'active' && token.activationProgress >= 1)) {
        this.cancelDeactivation(touchId);
      }
      return;
    }

    const existingToken = this.findTokenAtPosition(gridX, gridY);
    if (existingToken) {
      // Only cancel deactivation if token is actually deactivating or fully active
      if (existingToken.state === 'deactivating' || (existingToken.state === 'active' && existingToken.activationProgress >= 1)) {
        this.cancelDeactivation(existingToken.id);
      }
      return;
    }

    if (this.activeTokens.size >= this.config.maxTokens) {
      console.warn('Maximum number of dummy tokens reached');
      return;
    }

    this.createToken(touchId, gridX, gridY);
  }

  handleTouchEnd(touchId) {
    const token = this.activeTokens.get(touchId);
    if (token && (token.state === 'activating' || token.state === 'active')) {
      // Always start deactivation when touch ends
      this.startDeactivation(touchId);
    }
  }

  createToken(touchId, gridX, gridY) {
    const colorInfo = this.getNextAvailableColor();
    
    const token = {
      id: touchId,
      gridX,
      gridY,
      color: colorInfo.color,
      priority: colorInfo.priority,
      state: 'activating',
      activationProgress: 0,
      visionRadius: 0,
      createdAt: Date.now(),
      lastTouchTime: Date.now()
    };

    this.activeTokens.set(touchId, token);
    this.startActivation(touchId);
  }

  startActivation(tokenId) {
    const activationTimer = setTimeout(() => {
      const token = this.activeTokens.get(tokenId);
      if (token && token.state === 'activating') {
        this.animateActivation(tokenId);
      }
    }, this.config.activationDelay);

    this.activationTimers.set(tokenId, activationTimer);
  }

  animateActivation(tokenId) {
    const startTime = Date.now();
    const duration = this.config.activationDuration;

    const animate = () => {
      const token = this.activeTokens.get(tokenId);
      if (!token || token.state !== 'activating') {
        return;
      }

      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      token.activationProgress = this.easeOutCubic(progress);
      token.visionRadius = token.activationProgress * this.config.maxVisionRadius;

      if (progress >= 1) {
        token.state = 'active';
        this.animationFrameIds.delete(tokenId);
      } else {
        const frameId = requestAnimationFrame(animate);
        this.animationFrameIds.set(tokenId, frameId);
      }
    };

    animate();
  }

  startDeactivation(tokenId) {
    const token = this.activeTokens.get(tokenId);
    if (!token) return;

    token.state = 'deactivating';

    const deactivationTimer = setTimeout(() => {
      const currentToken = this.activeTokens.get(tokenId);
      if (currentToken && currentToken.state === 'deactivating') {
        this.animateDeactivation(tokenId);
      }
    }, this.config.deactivationDelay);

    this.deactivationTimers.set(tokenId, deactivationTimer);
  }

  animateDeactivation(tokenId) {
    const startTime = Date.now();
    const duration = this.config.deactivationDuration;
    const token = this.activeTokens.get(tokenId);
    if (!token) return;

    const startProgress = token.activationProgress;

    const animate = () => {
      const currentToken = this.activeTokens.get(tokenId);
      if (!currentToken || currentToken.state !== 'deactivating') {
        return;
      }

      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      currentToken.activationProgress = startProgress * (1 - this.easeInCubic(progress));
      currentToken.visionRadius = currentToken.activationProgress * this.config.maxVisionRadius;

      if (progress >= 1) {
        this.removeToken(tokenId);
      } else {
        const frameId = requestAnimationFrame(animate);
        this.animationFrameIds.set(tokenId, frameId);
      }
    };

    animate();
  }

  cancelDeactivation(tokenId) {
    const token = this.activeTokens.get(tokenId);
    if (!token) return;

    if (token.state !== 'deactivating') return;

    if (this.deactivationTimers.has(tokenId)) {
      clearTimeout(this.deactivationTimers.get(tokenId));
      this.deactivationTimers.delete(tokenId);
    }

    if (this.animationFrameIds.has(tokenId)) {
      cancelAnimationFrame(this.animationFrameIds.get(tokenId));
      this.animationFrameIds.delete(tokenId);
    }

    token.state = 'activating';
    this.animateReactivation(tokenId);
    token.lastTouchTime = Date.now();
  }

  animateReactivation(tokenId) {
    const startTime = Date.now();
    const duration = this.config.activationDuration;
    const token = this.activeTokens.get(tokenId);
    if (!token) return;

    const startProgress = token.activationProgress;

    const animate = () => {
      const currentToken = this.activeTokens.get(tokenId);
      if (!currentToken || currentToken.state !== 'activating') {
        return;
      }

      const elapsed = Date.now() - startTime;
      const normalizedProgress = Math.min(elapsed / duration, 1);
      
      currentToken.activationProgress = startProgress + (1 - startProgress) * this.easeOutCubic(normalizedProgress);
      currentToken.visionRadius = currentToken.activationProgress * this.config.maxVisionRadius;

      if (normalizedProgress >= 1) {
        currentToken.state = 'active';
        currentToken.activationProgress = 1;
        currentToken.visionRadius = this.config.maxVisionRadius;
      } else {
        const frameId = requestAnimationFrame(animate);
        this.animationFrameIds.set(tokenId, frameId);
      }
    };

    animate();
  }

  removeToken(tokenId) {
    const token = this.activeTokens.get(tokenId);
    
    if (this.activationTimers.has(tokenId)) {
      clearTimeout(this.activationTimers.get(tokenId));
      this.activationTimers.delete(tokenId);
    }

    if (this.deactivationTimers.has(tokenId)) {
      clearTimeout(this.deactivationTimers.get(tokenId));
      this.deactivationTimers.delete(tokenId);
    }

    if (this.animationFrameIds.has(tokenId)) {
      cancelAnimationFrame(this.animationFrameIds.get(tokenId));
      this.animationFrameIds.delete(tokenId);
    }

    if (token) {
      this.returnSlot(token.priority, token.color);
    }

    this.activeTokens.delete(tokenId);
  }

  findTokenAtPosition(gridX, gridY, tolerance = 0.5) {
    for (const token of this.activeTokens.values()) {
      const dx = Math.abs(token.gridX - gridX);
      const dy = Math.abs(token.gridY - gridY);
      if (dx <= tolerance && dy <= tolerance) {
        return token;
      }
    }
    return null;
  }

  initializeAvailableSlots() {
    this.availableSlots = [];
    for (let i = 0; i < this.config.colors.length; i++) {
      if (this.config.enabledColors[i]) {
        this.availableSlots.push({
          color: this.config.colors[i],
          priority: this.config.priorities[i] || (i + 1),
          index: i
        });
      }
    }
    this.availableSlots.sort((a, b) => a.priority - b.priority);
  }

  getNextAvailableColor() {
    if (this.availableSlots.length === 0) {
      return { color: '#00FFFF', priority: 1 };
    }

    const slot = this.availableSlots.shift();
    return { color: slot.color, priority: slot.priority };
  }

  returnSlot(priority, color) {
    const slot = { color, priority };
    
    let insertIndex = this.availableSlots.findIndex(s => s.priority > priority);
    if (insertIndex === -1) {
      this.availableSlots.push(slot);
    } else {
      this.availableSlots.splice(insertIndex, 0, slot);
    }
  }

  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    this.initializeAvailableSlots();
  }

  getActiveTokens() {
    return Array.from(this.activeTokens.values());
  }

  clear() {
    for (const tokenId of this.activeTokens.keys()) {
      this.removeToken(tokenId);
    }
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  easeInCubic(t) {
    return t * t * t;
  }

  moveToken(tokenId, newGridX, newGridY) {
    const token = this.activeTokens.get(tokenId);
    if (token && token.state === 'active') {
      token.gridX = newGridX;
      token.gridY = newGridY;
      token.lastTouchTime = Date.now();
      return true;
    }
    return false;
  }
}