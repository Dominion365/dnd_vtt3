/**
 * TimeOfDayManager
 * 
 * Manages time of day lighting effects with presets and custom settings.
 * Renders a colored overlay on the game canvas to simulate different lighting conditions.
 */

export const TIME_OF_DAY_PRESETS = {
    DAWN: 'dawn',
    MORNING: 'morning',
    DAY: 'day',
    AFTERNOON: 'afternoon',
    DUSK: 'dusk',
    EVENING: 'evening',
    NIGHT: 'night',
    MIDNIGHT: 'midnight'
};

// Preset configurations with color overlays
const PRESET_CONFIG = {
    [TIME_OF_DAY_PRESETS.DAWN]: {
        name: 'Dawn',
        icon: '🌅',
        color: { r: 255, g: 180, b: 120 },  // Warm orange-pink
        opacity: 0.15,
        description: 'Early morning warmth'
    },
    [TIME_OF_DAY_PRESETS.MORNING]: {
        name: 'Morning',
        icon: '🌤️',
        color: { r: 255, g: 245, b: 200 },  // Light yellow
        opacity: 0.05,
        description: 'Bright morning light'
    },
    [TIME_OF_DAY_PRESETS.DAY]: {
        name: 'Day',
        icon: '☀️',
        color: { r: 255, g: 255, b: 255 },  // Neutral
        opacity: 0,
        description: 'Clear daylight'
    },
    [TIME_OF_DAY_PRESETS.AFTERNOON]: {
        name: 'Afternoon',
        icon: '🌞',
        color: { r: 255, g: 235, b: 180 },  // Warm yellow
        opacity: 0.08,
        description: 'Warm afternoon sun'
    },
    [TIME_OF_DAY_PRESETS.DUSK]: {
        name: 'Dusk',
        icon: '🌆',
        color: { r: 255, g: 140, b: 80 },   // Orange-red
        opacity: 0.20,
        description: 'Golden hour sunset'
    },
    [TIME_OF_DAY_PRESETS.EVENING]: {
        name: 'Evening',
        icon: '🌇',
        color: { r: 120, g: 80, b: 160 },   // Purple twilight
        opacity: 0.25,
        description: 'Twilight purple'
    },
    [TIME_OF_DAY_PRESETS.NIGHT]: {
        name: 'Night',
        icon: '🌙',
        color: { r: 30, g: 50, b: 100 },    // Dark blue
        opacity: 0.35,
        description: 'Moonlit night'
    },
    [TIME_OF_DAY_PRESETS.MIDNIGHT]: {
        name: 'Midnight',
        icon: '🌑',
        color: { r: 10, g: 15, b: 40 },     // Deep blue-black
        opacity: 0.50,
        description: 'Deep darkness'
    }
};

export class TimeOfDayManager {
    constructor() {
        this.currentPreset = TIME_OF_DAY_PRESETS.DAY;
        this.customDarkness = 0;  // Additional darkness overlay (0-1)
        this.customColor = null;  // Optional custom tint { r, g, b }
        this.enabled = true;
        this.viewport = { width: 1920, height: 1080 };

        // For smooth transitions
        this.transitionDuration = 1000; // ms
        this.transitioning = false;
        this.transitionStart = 0;
        this.fromColor = null;
        this.toColor = null;
        this.fromOpacity = 0;
        this.toOpacity = 0;
    }

    /**
     * Get all available presets for UI
     */
    static getPresets() {
        return Object.entries(PRESET_CONFIG).map(([key, config]) => ({
            id: key,
            ...config
        }));
    }

    /**
     * Get current preset configuration
     */
    getPresetConfig() {
        return PRESET_CONFIG[this.currentPreset] || PRESET_CONFIG[TIME_OF_DAY_PRESETS.DAY];
    }

    /**
     * Set time of day preset
     */
    setPreset(preset, animate = true) {
        if (!Object.values(TIME_OF_DAY_PRESETS).includes(preset)) {
            console.warn(`[TimeOfDayManager] Unknown preset: ${preset}`);
            return;
        }

        if (animate && this.currentPreset !== preset) {
            // Start transition animation
            const currentConfig = this.getPresetConfig();
            const targetConfig = PRESET_CONFIG[preset];

            this.transitioning = true;
            this.transitionStart = Date.now();
            this.fromColor = currentConfig.color;
            this.toColor = targetConfig.color;
            this.fromOpacity = currentConfig.opacity;
            this.toOpacity = targetConfig.opacity;
        }

        this.currentPreset = preset;
    }

    /**
     * Set custom darkness level (0-1)
     */
    setCustomDarkness(darkness) {
        this.customDarkness = Math.max(0, Math.min(1, darkness));
    }

    /**
     * Set custom color tint
     */
    setCustomColor(color) {
        this.customColor = color; // { r, g, b } or null
    }

    /**
     * Enable/disable time of day overlay
     */
    setEnabled(enabled) {
        this.enabled = enabled;
    }

    /**
     * Update viewport dimensions
     */
    setViewport(width, height) {
        this.viewport = { width, height };
    }

    /**
     * Update transition state
     */
    update(currentTime) {
        if (!this.transitioning) return;

        const elapsed = currentTime - this.transitionStart;
        const progress = Math.min(1, elapsed / this.transitionDuration);

        if (progress >= 1) {
            this.transitioning = false;
        }
    }

    /**
     * Calculate current overlay color and opacity
     */
    getCurrentOverlay() {
        const config = this.getPresetConfig();
        let color = config.color;
        let opacity = config.opacity;

        // Apply transition interpolation
        if (this.transitioning && this.fromColor && this.toColor) {
            const elapsed = Date.now() - this.transitionStart;
            const progress = Math.min(1, elapsed / this.transitionDuration);
            const eased = this.easeInOutCubic(progress);

            color = {
                r: Math.round(this.fromColor.r + (this.toColor.r - this.fromColor.r) * eased),
                g: Math.round(this.fromColor.g + (this.toColor.g - this.fromColor.g) * eased),
                b: Math.round(this.fromColor.b + (this.toColor.b - this.fromColor.b) * eased)
            };
            opacity = this.fromOpacity + (this.toOpacity - this.fromOpacity) * eased;
        }

        // Apply custom color if set
        if (this.customColor) {
            color = this.customColor;
        }

        // Add custom darkness
        const totalOpacity = Math.min(1, opacity + this.customDarkness);

        return { color, opacity: totalOpacity };
    }

    /**
     * Easing function for smooth transitions
     */
    easeInOutCubic(t) {
        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    /**
     * Render the time of day overlay
     */
    render(ctx) {
        if (!this.enabled) return;

        const { color, opacity } = this.getCurrentOverlay();

        if (opacity <= 0) return;

        const { width, height } = this.viewport;

        ctx.save();

        // Reset transform to screen space so overlay covers literal canvas area
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        // Use multiply blend mode for more natural lighting effect
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = opacity;

        // Calculate the actual overlay color (blend towards the tint)
        // For multiply, we want lighter colors to have less effect
        const blendedColor = {
            r: 255 - (255 - color.r) * opacity,
            g: 255 - (255 - color.g) * opacity,
            b: 255 - (255 - color.b) * opacity
        };

        ctx.fillStyle = `rgb(${Math.round(blendedColor.r)}, ${Math.round(blendedColor.g)}, ${Math.round(blendedColor.b)})`;
        ctx.fillRect(0, 0, width, height);

        // Add darkness overlay with normal blend
        if (this.customDarkness > 0) {
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = this.customDarkness * 0.8; // Boost darkness effectiveness in screen space
            ctx.fillStyle = 'rgb(0, 0, 0)';
            ctx.fillRect(0, 0, width, height);
        }

        ctx.restore();
    }

    /**
     * Get current state for serialization
     */
    getState() {
        return {
            preset: this.currentPreset,
            customDarkness: this.customDarkness,
            customColor: this.customColor,
            enabled: this.enabled
        };
    }

    /**
     * Restore state from serialized data
     */
    setState(data) {
        if (data) {
            if (data.preset) this.setPreset(data.preset, false);
            if (typeof data.customDarkness === 'number') this.setCustomDarkness(data.customDarkness);
            if (data.customColor) this.setCustomColor(data.customColor);
            if (typeof data.enabled === 'boolean') this.setEnabled(data.enabled);
        }
    }
}
