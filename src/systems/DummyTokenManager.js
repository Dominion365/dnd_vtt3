/**
 * Dummy Token Manager - IR Touchscreen-based Physical Miniature Tracking
 * Manages touch-based token creation, animation, and lifecycle
 * 
 * Supports:
 * - Persistent placement mode (tokens stay after touch release)
 * - Instant activation (no delay, or configurable delay)
 * - Per-token vision radius and entity binding
 * - Drag-to-move from any state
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
      activationDelay: 0,         // 0 = instant activation
      activationDuration: 500,
      deactivationDelay: 1500,
      deactivationDuration: 500,
      maxVisionRadius: 15,
      persistOnRelease: true,     // Don't deactivate on touch/mouse release
      colors: ['#00FFFF', '#FF00FF', '#FFA500', '#00FF00', '#FDF500', '#D1C5C0'],
      priorities: [1, 2, 3, 4, 5, 6],
      enabledColors: [true, true, true, true, false, false],
      visionRadii: [15, 15, 15, 15, 15, 15],
      boundEntities: [null, null, null, null, null, null]
    };

    this.initializeAvailableSlots();
  }

  handleTouchStart(touchId, gridX, gridY) {
    if (this.activeTokens.has(touchId)) {
      const token = this.activeTokens.get(touchId);
      if (token.state === 'deactivating' || (token.state === 'active' && token.activationProgress >= 1)) {
        this.cancelDeactivation(touchId);
      }
      return;
    }

    const existingToken = this.findTokenAtPosition(gridX, gridY);
    if (existingToken) {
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
    // If persistOnRelease is enabled, don't deactivate
    if (this.config.persistOnRelease) {
      return;
    }

    const token = this.activeTokens.get(touchId);
    if (token && (token.state === 'activating' || token.state === 'active')) {
      this.startDeactivation(touchId);
    }
  }

  createToken(touchId, gridX, gridY) {
    const colorInfo = this.getNextAvailableColor();

    // Determine if we should activate instantly
    const instantActivation = this.config.activationDelay === 0;

    const token = {
      id: touchId,
      gridX,
      gridY,
      color: colorInfo.color,
      priority: colorInfo.priority,
      slotIndex: colorInfo.slotIndex,
      boundEntityId: colorInfo.boundEntityId || null,
      state: instantActivation ? 'active' : 'activating',
      activationProgress: instantActivation ? 1 : 0,
      visionRadius: instantActivation ? (colorInfo.visionRadius || this.config.maxVisionRadius) : 0,
      maxVisionRadius: colorInfo.visionRadius || this.config.maxVisionRadius,
      createdAt: Date.now(),
      lastTouchTime: Date.now()
    };

    this.activeTokens.set(touchId, token);

    // Only start activation animation if not instant
    if (!instantActivation) {
      this.startActivation(touchId);
    }
  }

  startActivation(tokenId) {
    const delay = this.config.activationDelay || 0;

    if (delay === 0) {
      // Start animation immediately
      this.animateActivation(tokenId);
      return;
    }

    const activationTimer = setTimeout(() => {
      const token = this.activeTokens.get(tokenId);
      if (token && token.state === 'activating') {
        this.animateActivation(tokenId);
      }
    }, delay);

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
      token.visionRadius = token.activationProgress * token.maxVisionRadius;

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

    const delay = this.config.deactivationDelay || 1500;

    const deactivationTimer = setTimeout(() => {
      const currentToken = this.activeTokens.get(tokenId);
      if (currentToken && currentToken.state === 'deactivating') {
        this.animateDeactivation(tokenId);
      }
    }, delay);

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
      currentToken.visionRadius = currentToken.activationProgress * currentToken.maxVisionRadius;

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
      currentToken.visionRadius = currentToken.activationProgress * currentToken.maxVisionRadius;

      if (normalizedProgress >= 1) {
        currentToken.state = 'active';
        currentToken.activationProgress = 1;
        currentToken.visionRadius = currentToken.maxVisionRadius;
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
      this.returnSlot(token.priority, token.color, token.slotIndex);
    }

    this.activeTokens.delete(tokenId);
  }

  /**
   * Explicitly remove a token by its ID (for tap-to-remove behavior)
   */
  removeTokenById(tokenId) {
    this.removeToken(tokenId);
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
          index: i,
          slotIndex: i,
          visionRadius: (this.config.visionRadii && this.config.visionRadii[i]) || this.config.maxVisionRadius,
          boundEntityId: (this.config.boundEntities && this.config.boundEntities[i]) || null
        });
      }
    }
    this.availableSlots.sort((a, b) => a.priority - b.priority);
  }

  getNextAvailableColor() {
    if (this.availableSlots.length === 0) {
      return { color: '#00FFFF', priority: 1, slotIndex: -1, visionRadius: this.config.maxVisionRadius, boundEntityId: null };
    }

    const slot = this.availableSlots.shift();
    return {
      color: slot.color,
      priority: slot.priority,
      slotIndex: slot.slotIndex,
      visionRadius: slot.visionRadius,
      boundEntityId: slot.boundEntityId
    };
  }

  returnSlot(priority, color, slotIndex) {
    const visionRadius = (this.config.visionRadii && this.config.visionRadii[slotIndex]) || this.config.maxVisionRadius;
    const boundEntityId = (this.config.boundEntities && this.config.boundEntities[slotIndex]) || null;
    const slot = { color, priority, slotIndex, visionRadius, boundEntityId };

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
    for (const tokenId of [...this.activeTokens.keys()]) {
      this.removeToken(tokenId);
    }
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  easeInCubic(t) {
    return t * t * t;
  }

  /**
   * Move a token to a new position. Works in any state (active, activating, deactivating).
   */
  moveToken(tokenId, newGridX, newGridY) {
    const token = this.activeTokens.get(tokenId);
    if (token) {
      token.gridX = newGridX;
      token.gridY = newGridY;
      token.lastTouchTime = Date.now();
      return true;
    }
    return false;
  }

  /**
   * Create a token for a specific slot (used by auto-populate features).
   * Returns the created token or null if the slot is not available.
   */
  createTokenForSlot(slotIndex, gridX, gridY) {
    if (slotIndex < 0 || slotIndex >= this.config.colors.length) return null;
    if (!this.config.enabledColors[slotIndex]) return null;
    if (this.activeTokens.size >= this.config.maxTokens) return null;

    // Remove slot from available slots
    const availIdx = this.availableSlots.findIndex(s => s.slotIndex === slotIndex);
    if (availIdx === -1) return null; // Slot already in use
    this.availableSlots.splice(availIdx, 1);

    const touchId = `slot-${slotIndex}-${Date.now()}`;
    const token = {
      id: touchId,
      gridX,
      gridY,
      color: this.config.colors[slotIndex],
      priority: this.config.priorities[slotIndex] || (slotIndex + 1),
      slotIndex: slotIndex,
      boundEntityId: (this.config.boundEntities && this.config.boundEntities[slotIndex]) || null,
      state: 'active',
      activationProgress: 1,
      visionRadius: (this.config.visionRadii && this.config.visionRadii[slotIndex]) || this.config.maxVisionRadius,
      maxVisionRadius: (this.config.visionRadii && this.config.visionRadii[slotIndex]) || this.config.maxVisionRadius,
      createdAt: Date.now(),
      lastTouchTime: Date.now()
    };

    this.activeTokens.set(touchId, token);
    return token;
  }
}