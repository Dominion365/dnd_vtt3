/**
 * Map Morphing Transition Manager
 * Handles smooth fade transitions for building entry/exit
 */

export class MorphTransitionManager {
    constructor() {
        this.activeTransitions = new Map();
        this.rafId = null;
        this.lastTime = 0;
    }

    /**
     * Start or update a morph transition
     * @param {string} zoneId - Zone identifier
     * @param {Object} morphData - Morph region data
     * @param {Function} updateCallback - State update callback
     */
    startTransition(zoneId, morphData, updateCallback) {
        const existing = this.activeTransitions.get(zoneId);

        if (morphData.isFadingOut) {
            // Fading out - transition opacity from current to 0
            this.activeTransitions.set(zoneId, {
                zoneId,
                startOpacity: existing?.currentOpacity || morphData.opacity || 1.0,
                targetOpacity: 0.0,
                currentOpacity: existing?.currentOpacity || morphData.opacity || 1.0,
                duration: 300, // 300ms fade out
                elapsed: 0,
                isFadingOut: true,
                updateCallback
            });
        } else {
            // Fading in - transition opacity from 0 to 1
            this.activeTransitions.set(zoneId, {
                zoneId,
                startOpacity: existing?.currentOpacity || 0.0,
                targetOpacity: 1.0,
                currentOpacity: existing?.currentOpacity || 0.0,
                duration: 500, // 500ms fade in
                elapsed: 0,
                isFadingOut: false,
                updateCallback
            });
        }

        // Start animation loop if not already running
        if (!this.rafId) {
            this.lastTime = performance.now();
            this.animate();
        }
    }

    /**
     * Cancel a transition
     */
    cancelTransition(zoneId) {
        this.activeTransitions.delete(zoneId);
        if (this.activeTransitions.size === 0 && this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    /**
     * Animation loop
     */
    animate = () => {
        const now = performance.now();
        const deltaTime = now - this.lastTime;
        this.lastTime = now;

        // Update all active transitions
        for (const [zoneId, transition] of this.activeTransitions.entries()) {
            transition.elapsed += deltaTime;

            // Calculate progress (0 to 1)
            const progress = Math.min(1.0, transition.elapsed / transition.duration);

            // Ease-in-out function for smooth transition
            const eased = this.easeInOutCubic(progress);

            // Calculate current opacity
            transition.currentOpacity = transition.startOpacity +
                (transition.targetOpacity - transition.startOpacity) * eased;

            // Update state via callback
            if (transition.updateCallback) {
                transition.updateCallback(zoneId, {
                    opacity: transition.currentOpacity,
                    isTransitioning: progress < 1.0,
                    isFadingOut: transition.isFadingOut
                });
            }

            // Remove completed transitions
            if (progress >= 1.0) {
                if (transition.isFadingOut) {
                    // Fade out complete - completely remove the morphed region
                    transition.updateCallback(zoneId, null); // null = remove
                }
                this.activeTransitions.delete(zoneId);
            }
        }

        // Continue animation if there are active transitions
        if (this.activeTransitions.size > 0) {
            this.rafId = requestAnimationFrame(this.animate);
        } else {
            this.rafId = null;
        }
    };

    /**
     * Easing function for smooth animation
     */
    easeInOutCubic(t) {
        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    /**
     * Clean up
     */
    destroy() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        this.activeTransitions.clear();
    }
}
