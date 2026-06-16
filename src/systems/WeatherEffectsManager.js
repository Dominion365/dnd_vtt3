/**
 * WeatherEffectsManager
 * 
 * Manages weather particle effects like rain, snow, dust, clouds, and leaves.
 * Inspired by FoundryVTT's FXMaster module.
 * Uses image-based rendering for clouds and leaves for better visual quality.
 */

export const WEATHER_TYPES = {
    NONE: 'none',
    RAIN: 'rain',
    SNOW: 'snow',
    DUST: 'dust',
    CLOUDS: 'clouds',
    LEAVES: 'leaves',
    FOG: 'fog',
    // New Types
    BIRDS: 'birds',
    BATS: 'bats',
    SPIDERS: 'spiders',
    RATS: 'rats',
    CROWS: 'crows',
    EAGLES: 'eagles',
    EMBERS: 'embers',
    RAIN_TOP: 'rain_top' // Enhanced top-down rain
};

// Perspective modes for rain/snow
export const WEATHER_PERSPECTIVE = {
    SIDE_VIEW: 'side-view',   // Particles fall across screen (like looking through window)
    TOP_DOWN: 'top-down'      // Particles appear as splashes/landing (bird's eye view)
};

// Image asset paths
const WEATHER_ASSETS = {
    clouds: [
        '/assets/weather/clouds/cloud1.webp',
        '/assets/weather/clouds/cloud2.webp',
        '/assets/weather/clouds/cloud3.webp',
        '/assets/weather/clouds/cloud4.webp'
    ],
    leaves: [
        '/assets/weather/leaves/leaf1.webp',
        '/assets/weather/leaves/leaf2.webp',
        '/assets/weather/leaves/leaf3.webp',
        '/assets/weather/leaves/leaf4.webp',
        '/assets/weather/leaves/leaf5.webp',
        '/assets/weather/leaves/leaf6.webp'
    ],
    // New Assets
    birds: [
        '/assets/weather/birds/bird1.webp',
        '/assets/weather/birds/bird2.webp',
        '/assets/weather/birds/bird3.webp'
    ],
    bats: [
        '/assets/weather/bats/bat1.webp',
        '/assets/weather/bats/bat2.webp',
        '/assets/weather/bats/bat3.webp',
        '/assets/weather/bats/bat4.webp',
        '/assets/weather/bats/bat5.webp'
    ],
    crows: [
        '/assets/weather/crows/crow1.webp',
        '/assets/weather/crows/crow2.webp',
        '/assets/weather/crows/crow3.webp',
        '/assets/weather/crows/crow4.webp'
    ],
    eagles: [
        '/assets/weather/eagles/eagle.webp'
    ],
    rats: [
        '/assets/weather/rats/rat1.webp',
        '/assets/weather/rats/rat2.webp',
        '/assets/weather/rats/rat3.webp',
        '/assets/weather/rats/rat4.webp',
        '/assets/weather/rats/rat5.webp'
    ],
    spiders: [
        '/assets/weather/spiders/spider01.webp',
        '/assets/weather/spiders/spider02.webp',
        '/assets/weather/spiders/spider03.webp',
        '/assets/weather/spiders/spider04.webp'
    ],
    embers: [
        '/assets/weather/embers/ember.webp'
    ],
    rain_top: [
        '/assets/weather/rain/drop.webp',
        '/assets/weather/rain/rain.webp'
    ]
};

class Particle {
    constructor(x, y, vx, vy, size, color, data = {}) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.color = color;
        this.alpha = data.alpha ?? 1;
        this.rotation = data.rotation ?? 0;
        this.rotationSpeed = data.rotationSpeed ?? 0;
        this.lifetime = data.lifetime ?? Infinity;
        this.age = 0;
        this.data = data; // Additional type-specific data
    }

    update(deltaTime) {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.rotation += this.rotationSpeed * deltaTime;
        this.age += deltaTime;
    }

    isAlive() {
        return this.age < this.lifetime;
    }
}

// Global tracking for weather image loading (persists across WeatherEffectsManager instances)
const _weatherImageState = {
    loading: false,
    attempted: false,
    failedUrls: new Set(),
    imageCache: null
};

export class WeatherEffectsManager {
    // Use module-level state so it persists across re-instantiation
    static get _globalLoadingImages() { return _weatherImageState.loading; }
    static set _globalLoadingImages(v) { _weatherImageState.loading = v; }
    static get _globalImagesLoadAttempted() { return _weatherImageState.attempted; }
    static set _globalImagesLoadAttempted(v) { _weatherImageState.attempted = v; }
    static get _globalFailedUrls() { return _weatherImageState.failedUrls; }
    static get _globalImageCache() { return _weatherImageState.imageCache; }
    static set _globalImageCache(v) { _weatherImageState.imageCache = v; }

    constructor() {
        // Multi-effect support: track settings per effect type
        this.activeEffects = new Map(); // Map<effectType, { intensity, scale, perspective }>

        // Particle pools per effect type for independent management
        this.particlesByEffect = new Map();
        this.particlePoolsByEffect = new Map();

        // Initialize empty particle arrays for each effect type
        Object.values(WEATHER_TYPES).forEach(type => {
            if (type !== WEATHER_TYPES.NONE) {
                this.particlesByEffect.set(type, []);
                this.particlePoolsByEffect.set(type, []);
            }
        });

        this.maxParticlesPerEffect = 3000;
        this.viewport = { width: 1920, height: 1080, offsetX: 0, offsetY: 0 };
        this.walls = []; // Map walls for collision detection
        this.lastUpdateTime = Date.now();

        // Image cache for cloud and leaf textures
        this.imageCache = new Map();
        this.imagesLoaded = false;

        // Load weather images
        this.loadWeatherImages();

        // Legacy single-effect properties (for backward compatibility)
        this.activeEffect = WEATHER_TYPES.NONE;
        this.intensity = 0;
        this.particles = [];
        this.particlePool = [];
        this.maxParticles = 500;
        this.perspectiveMode = WEATHER_PERSPECTIVE.SIDE_VIEW;

        // Effect-specific configuration
        this.effectConfig = {
            [WEATHER_TYPES.RAIN]: {
                particleCount: (intensity) => {
                    const baseCount = Math.floor(50 + intensity * 350);
                    // Boost density significantly for top-down ripples to be visible on large maps
                    return this.perspectiveMode === WEATHER_PERSPECTIVE.TOP_DOWN ? baseCount * 3 : baseCount;
                },
                spawnRate: 300, // particles per second at max intensity
                color: 'rgba(174, 194, 224, 0.7)',
                velocityY: 1200, // pixels per second - fast rain
                velocityX: -100, // slight wind angle
                size: { min: 1.5, max: 3 },
                streakLength: 25
            },
            [WEATHER_TYPES.SNOW]: {
                particleCount: (intensity) => Math.floor(30 + intensity * 270),
                spawnRate: 150,
                color: 'rgba(255, 255, 255, 0.9)',
                velocityY: 80,
                velocityXRange: [-30, 30],
                size: { min: 2, max: 6 },
                sway: { amplitude: 50, frequency: 0.003 }
            },
            [WEATHER_TYPES.DUST]: {
                particleCount: (intensity) => Math.floor(30 + intensity * 170),
                spawnRate: 80,
                colors: [
                    'rgba(194, 178, 128, 0.7)',  // Sandy
                    'rgba(210, 180, 140, 0.6)',  // Tan
                    'rgba(160, 140, 100, 0.5)',  // Darker dust
                    'rgba(220, 200, 150, 0.6)'   // Light sand
                ],
                velocityX: 250, // Strong horizontal wind
                velocityYRange: [-40, 40],
                size: { min: 3, max: 12 }, // Bigger particles
                turbulence: 80,
                fadeIn: true
            },
            [WEATHER_TYPES.CLOUDS]: {
                particleCount: (intensity) => Math.floor(4 + intensity * 8),
                spawnRate: 0.3, // Very slow spawn
                velocityX: 25, // Slow drift
                velocityY: 0,
                size: { min: 300, max: 600 }, // Large cloud sprites
                alpha: { min: 0.4, max: 0.8 }
            },
            [WEATHER_TYPES.LEAVES]: {
                particleCount: (intensity) => Math.floor(10 + intensity * 50),
                spawnRate: 25,
                velocityY: 100,
                velocityXRange: [-60, 80],
                size: { min: 20, max: 45 }, // Size for image sprites
                rotationSpeed: { min: -3, max: 3 },
                windGustChance: 0.02 // Chance of wind gust per frame
            },
            [WEATHER_TYPES.FOG]: {
                particleCount: (intensity) => Math.floor(5 + intensity * 10),
                spawnRate: 0.5,
                velocityX: 15,
                velocityY: 5,
                size: { min: 400, max: 800 },
                alpha: { min: 0.15, max: 0.35 }
            },
            // Animal & Enhanced Effects
            [WEATHER_TYPES.BIRDS]: {
                particleCount: (intensity) => Math.floor(2 + intensity * 8),
                spawnRate: 0.5,
                velocityXRange: [100, 200], // Fly right
                velocityYRange: [-20, 20],
                size: { min: 20, max: 40 },
                flock: true,
                animationSpeed: 8 // FPS for frame cycling
            },
            [WEATHER_TYPES.CROWS]: {
                particleCount: (intensity) => Math.floor(2 + intensity * 10),
                spawnRate: 0.8,
                velocityXRange: [-200, -100], // Fly left
                velocityYRange: [-30, 30],
                size: { min: 25, max: 45 },
                flock: true,
                animationSpeed: 10
            },
            [WEATHER_TYPES.BATS]: {
                particleCount: (intensity) => Math.floor(5 + intensity * 20),
                spawnRate: 2,
                velocityXRange: [-250, 250], // Fast, erratic
                velocityYRange: [-150, 150],
                size: { min: 15, max: 30 },
                erratic: true, // Special movement
                animationSpeed: 12
            },
            [WEATHER_TYPES.EAGLES]: {
                particleCount: (intensity) => Math.floor(1 + intensity * 2), // Very few
                spawnRate: 0.1,
                velocityXRange: [50, 150],
                velocityYRange: [-10, 10],
                size: { min: 60, max: 100 }, // Big
                soar: true, // Slow turns
                animationSpeed: 0 // Eagles usually soar without vigorous flapping
            },
            [WEATHER_TYPES.RATS]: {
                particleCount: (intensity) => Math.floor(5 + intensity * 15),
                spawnRate: 1,
                velocityXRange: [-100, 100],
                velocityYRange: [-100, 100], // Move anywhere on specific paths? Or just random walk
                size: { min: 15, max: 25 },
                ground: true,
                animationSpeed: 12
            },
            [WEATHER_TYPES.SPIDERS]: {
                particleCount: (intensity) => Math.floor(5 + intensity * 12),
                spawnRate: 0.7,
                velocityXRange: [-80, 80],
                velocityYRange: [-80, 80],
                size: { min: 10, max: 20 },
                ground: true,
                creep: true,
                animationSpeed: 10
            },
            [WEATHER_TYPES.EMBERS]: {
                particleCount: (intensity) => Math.floor(20 + intensity * 100),
                spawnRate: 20,
                velocityXRange: [-50, 50],
                velocityY: -80, // Rise up
                size: { min: 2, max: 6 },
                color: 'rgba(255, 100, 0, 0.8)',
                flicker: true
            },
            [WEATHER_TYPES.RAIN_TOP]: {
                particleCount: (intensity) => Math.floor(100 + intensity * 2400),
                spawnRate: 1500,
                size: { min: 10, max: 25 },
                splashSize: { min: 8, max: 20 },
                lifetime: { min: 0.4, max: 0.7 },
                splashLifetime: 0.3,
                color: 'rgba(200, 220, 255, 0.6)'
            }
        };
    }

    /**
     * Load weather images into cache
     */
    async loadWeatherImages() {
        // Prevent multiple simultaneous loads and repeated retries across ALL instances
        if (WeatherEffectsManager._globalLoadingImages || WeatherEffectsManager._globalImagesLoadAttempted) {
            // If already loaded by another instance, copy the shared cache
            if (WeatherEffectsManager._globalImageCache) {
                WeatherEffectsManager._globalImageCache.forEach((img, src) => {
                    this.imageCache.set(src, img);
                });
                this.imagesLoaded = true;
            }
            return;
        }
        WeatherEffectsManager._globalLoadingImages = true;
        WeatherEffectsManager._globalImagesLoadAttempted = true;

        const loadImage = (src) => {
            // Skip already cached or already failed URLs
            if (this.imageCache.has(src) || WeatherEffectsManager._globalFailedUrls.has(src)) {
                return Promise.resolve(this.imageCache.get(src) || null);
            }
            return new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    this.imageCache.set(src, img);
                    resolve(img);
                };
                img.onerror = () => {
                    // Only log once per URL globally, silently skip on subsequent attempts
                    if (!WeatherEffectsManager._globalFailedUrls.has(src)) {
                        WeatherEffectsManager._globalFailedUrls.add(src);
                        console.warn(`[WeatherEffectsManager] Failed to load: ${src}`);
                    }
                    resolve(null);
                };
                img.src = src;
            });
        };

        const allAssets = Object.values(WEATHER_ASSETS).flat();

        await Promise.all(allAssets.map(loadImage));
        this.imagesLoaded = true;
        WeatherEffectsManager._globalLoadingImages = false;
        // Store shared cache reference for other instances
        WeatherEffectsManager._globalImageCache = this.imageCache;
        console.log('[WeatherEffectsManager] Weather images loaded:', this.imageCache.size);
    }

    /**
     * Get random image from a category
     */
    getRandomImage(category) {
        const assets = WEATHER_ASSETS[category];
        if (!assets || assets.length === 0) return null;

        const path = assets[Math.floor(Math.random() * assets.length)];
        return this.imageCache.get(path) || null;
    }

    /**
     * Set the current weather effect
     */
    setWeatherEffect(type, intensity = 0.5) {
        if (!Object.values(WEATHER_TYPES).includes(type)) {
            console.warn(`[WeatherEffectsManager] Unknown weather type: ${type}`);
            return;
        }

        this.activeEffect = type;
        this.intensity = Math.max(0, Math.min(1, intensity));

        // Clear existing particles when changing effect
        this.clearParticles();

        // Initialize new particles for the effect
        if (type !== WEATHER_TYPES.NONE) {
            this.initializeParticles();
        }
    }

    /**
     * Clear all weather effects
     */
    clearWeather() {
        this.activeEffect = WEATHER_TYPES.NONE;
        this.intensity = 0;
        this.clearParticles();
    }

    /**
     * Update viewport dimensions
     */
    setViewport(width, height, offsetX = 0, offsetY = 0) {
        this.viewport = { width, height, offsetX, offsetY };
    }

    /**
     * Set perspective mode for rain/snow rendering
     * @param {string} mode - 'side-view' or 'top-down'
     */
    setPerspectiveMode(mode) {
        if (Object.values(WEATHER_PERSPECTIVE).includes(mode)) {
            const changed = this.perspectiveMode !== mode;
            this.perspectiveMode = mode;

            // Re-initialize particles if mode changed and effect is active
            if (changed && this.activeEffect !== WEATHER_TYPES.NONE) {
                this.clearParticles();
                this.initializeParticles();
            }
        }
    }

    /**
     * Get current perspective mode
     */
    getPerspectiveMode() {
        return this.perspectiveMode;
    }

    // ==================== MULTI-EFFECT METHODS ====================

    /**
     * Enable a weather effect with settings
     * @param {string} effectType - The effect type to enable
     * @param {object} settings - { intensity: 0-1, scale: 0.1-2.0, perspective: 'side-view'|'top-down' }
     */
    enableEffect(effectType, settings = {}) {
        if (!Object.values(WEATHER_TYPES).includes(effectType) || effectType === WEATHER_TYPES.NONE) {
            console.warn(`[WeatherEffectsManager] Cannot enable effect: ${effectType}`);
            return;
        }

        const currentSettings = this.activeEffects.get(effectType) || {};
        const newSettings = {
            intensity: Math.max(0, Math.min(1, settings.intensity ?? currentSettings.intensity ?? 0.5)),
            scale: Math.max(0.1, Math.min(2.0, settings.scale ?? currentSettings.scale ?? 1.0)),
            perspective: settings.perspective ?? currentSettings.perspective ?? WEATHER_PERSPECTIVE.SIDE_VIEW
        };

        const wasActive = this.activeEffects.has(effectType);
        this.activeEffects.set(effectType, newSettings);

        // Initialize particles if newly enabled
        if (!wasActive) {
            this.initializeEffectParticles(effectType);
        }

        // Also update legacy properties for backward compatibility
        this.syncLegacyState();
    }

    /**
     * Disable a weather effect
     */
    disableEffect(effectType) {
        if (this.activeEffects.has(effectType)) {
            this.activeEffects.delete(effectType);
            this.clearEffectParticles(effectType);
            this.syncLegacyState();
        }
    }

    /**
     * Check if an effect is enabled
     */
    isEffectEnabled(effectType) {
        return this.activeEffects.has(effectType);
    }

    /**
     * Get settings for an effect
     */
    getEffectSettings(effectType) {
        return this.activeEffects.get(effectType) || null;
    }

    /**
     * Set intensity for a specific effect
     */
    setEffectIntensity(effectType, intensity) {
        const settings = this.activeEffects.get(effectType);
        if (settings) {
            settings.intensity = Math.max(0, Math.min(1, intensity));
            this.syncLegacyState();
        }
    }

    /**
     * Set scale for a specific effect (0.1 = 10%, 2.0 = 200%)
     */
    setEffectScale(effectType, scale) {
        const settings = this.activeEffects.get(effectType);
        if (settings) {
            settings.scale = Math.max(0.1, Math.min(2.0, scale));
        }
    }

    /**
     * Set perspective for rain/snow effect
     */
    setEffectPerspective(effectType, perspective) {
        if (effectType !== WEATHER_TYPES.RAIN && effectType !== WEATHER_TYPES.SNOW) {
            return; // Only rain and snow support perspective
        }

        const settings = this.activeEffects.get(effectType);
        if (settings && Object.values(WEATHER_PERSPECTIVE).includes(perspective)) {
            const changed = settings.perspective !== perspective;
            settings.perspective = perspective;

            // Reinitialize particles if perspective changed
            if (changed) {
                this.clearEffectParticles(effectType);
                this.initializeEffectParticles(effectType);
            }

            // Update legacy perspective
            this.perspectiveMode = perspective;
        }
    }

    /**
     * Get all active effects with their settings
     */
    getActiveEffects() {
        const effects = {};
        this.activeEffects.forEach((settings, type) => {
            effects[type] = { ...settings };
        });
        return effects;
    }

    /**
     * Set wall data for collision detection
     * @param {Array} walls - Array of wall segments from the map
     */
    setWalls(walls) {
        this.walls = walls || [];
    }

    /**
     * Clear all active effects
     */
    clearAllEffects() {
        this.activeEffects.forEach((_, type) => {
            this.clearEffectParticles(type);
        });
        this.activeEffects.clear();
        this.syncLegacyState();
    }

    /**
     * Set multiple effects at once
     * @param {object} effects - { rain: { enabled, intensity, scale, perspective }, ... }
     */
    setEffects(effects) {
        Object.entries(effects).forEach(([type, config]) => {
            if (config.enabled) {
                this.enableEffect(type, {
                    intensity: config.intensity,
                    scale: config.scale,
                    perspective: config.perspective
                });
            } else {
                this.disableEffect(type);
            }
        });
    }

    /**
     * Sync legacy single-effect state for backward compatibility
     */
    syncLegacyState() {
        // Set activeEffect to first enabled effect (for backward compatibility)
        const firstEffect = this.activeEffects.keys().next().value;
        if (firstEffect) {
            this.activeEffect = firstEffect;
            const settings = this.activeEffects.get(firstEffect);
            this.intensity = settings?.intensity ?? 0.5;
            this.particles = this.particlesByEffect.get(firstEffect) || [];
        } else {
            this.activeEffect = WEATHER_TYPES.NONE;
            this.intensity = 0;
            this.particles = [];
        }
    }

    /**
     * Initialize particles for a specific effect
     */
    initializeEffectParticles(effectType) {
        const settings = this.activeEffects.get(effectType);
        if (!settings) return;

        const config = this.effectConfig[effectType];
        if (!config) return;

        const particles = this.particlesByEffect.get(effectType) || [];
        const targetCount = config.particleCount(settings.intensity);

        // Store current state for spawn methods
        this._currentEffectType = effectType;
        this._currentEffectSettings = settings;

        for (let i = 0; i < targetCount && particles.length < this.maxParticlesPerEffect; i++) {
            const particle = this.spawnEffectParticle(effectType, Math.random());
            if (particle) {
                particles.push(particle);
            }
        }

        this.particlesByEffect.set(effectType, particles);

        // Clear temp state
        this._currentEffectType = null;
        this._currentEffectSettings = null;
    }

    /**
     * Clear particles for a specific effect
     */
    clearEffectParticles(effectType) {
        const particles = this.particlesByEffect.get(effectType);
        const pool = this.particlePoolsByEffect.get(effectType) || [];

        if (particles) {
            pool.push(...particles);
            this.particlesByEffect.set(effectType, []);
        }

        this.particlePoolsByEffect.set(effectType, pool);
    }

    /**
     * Spawn a particle for a specific effect type
     */
    spawnEffectParticle(effectType, initialProgress = 0) {
        const settings = this.activeEffects.get(effectType);
        if (!settings) return null;

        const config = this.effectConfig[effectType];
        if (!config) return null;

        const { width, height } = this.viewport;
        const scale = settings.scale;

        // Temporarily set context for legacy spawn methods
        const prevActiveEffect = this.activeEffect;
        const prevPerspective = this.perspectiveMode;
        this.activeEffect = effectType;
        this.perspectiveMode = settings.perspective || WEATHER_PERSPECTIVE.SIDE_VIEW;

        let particle;
        switch (effectType) {
            case WEATHER_TYPES.RAIN:
                particle = this.spawnRainParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.SNOW:
                particle = this.spawnSnowParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.DUST:
                particle = this.spawnDustParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.CLOUDS:
            case WEATHER_TYPES.FOG:
                particle = this.spawnCloudParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.LEAVES:
                particle = this.spawnLeafParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.RAIN_TOP:
                particle = this.spawnRainTopParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.EMBERS:
                particle = this.spawnEmberParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.BIRDS:
            case WEATHER_TYPES.BATS:
            case WEATHER_TYPES.CROWS:
            case WEATHER_TYPES.EAGLES:
            case WEATHER_TYPES.RATS:
            case WEATHER_TYPES.SPIDERS:
                particle = this.spawnAnimalParticle(effectType, width, height, initialProgress);
                break;
        }

        // Apply scale to particle size
        if (particle) {
            const originalSize = particle.size;
            particle.size *= scale;
            particle.data.effectType = effectType;
            particle.data.scale = scale;
            particle.data.originalSize = originalSize;
        }

        // Restore context
        this.activeEffect = prevActiveEffect;
        this.perspectiveMode = prevPerspective;

        return particle;
    }

    // ==================== END MULTI-EFFECT METHODS ====================

    /**
     * Clear all particles
     */
    clearParticles() {
        // Return particles to pool
        this.particlePool.push(...this.particles);
        this.particles = [];
    }

    /**
     * Initialize particles for current effect
     */
    initializeParticles() {
        if (this.activeEffect === WEATHER_TYPES.NONE) return;

        const config = this.effectConfig[this.activeEffect];
        if (!config) return;

        const targetCount = config.particleCount(this.intensity);

        // Spawn initial particles distributed across viewport
        for (let i = 0; i < targetCount; i++) {
            this.spawnParticle(Math.random()); // Random vertical distribution
        }
    }

    /**
     * Get or create a particle from the pool
     */
    getParticle() {
        return this.particlePool.pop() || new Particle(0, 0, 0, 0, 1, '#fff');
    }

    /**
     * Return a particle to the pool
     */
    recycleParticle(particle) {
        if (this.particlePool.length < this.maxParticles * 2) {
            this.particlePool.push(particle);
        }
    }

    /**
     * Spawn a new particle based on current effect
     */
    spawnParticle(initialProgress = 0) {
        const config = this.effectConfig[this.activeEffect];
        if (!config) return;

        const { width, height } = this.viewport;
        let particle;

        switch (this.activeEffect) {
            case WEATHER_TYPES.RAIN:
                particle = this.spawnRainParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.SNOW:
                particle = this.spawnSnowParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.DUST:
                particle = this.spawnDustParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.CLOUDS:
            case WEATHER_TYPES.FOG:
                particle = this.spawnCloudParticle(width, height, initialProgress);
                break;
            case WEATHER_TYPES.LEAVES:
                particle = this.spawnLeafParticle(width, height, initialProgress);
                break;
        }

        if (particle && this.particles.length < this.maxParticles) {
            this.particles.push(particle);
        }
    }

    spawnRainParticle(width, height, initialProgress) {
        const config = this.effectConfig[WEATHER_TYPES.RAIN];

        // Top-down mode: rain appears as splash ripples on ground
        if (this.perspectiveMode === WEATHER_PERSPECTIVE.TOP_DOWN) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            const size = 3 + Math.random() * 8; // Ripple size

            return new Particle(x, y, 0, 0, size, config.color, {
                isTopDown: true,
                ripplePhase: 0,
                rippleSpeed: 3 + Math.random() * 2,
                maxRippleSize: size + 20 + Math.random() * 15,
                alpha: 0.6 + Math.random() * 0.3,
                lifetime: 0.8 + Math.random() * 0.4 // Ripples last 0.8-1.2 seconds
            });
        }

        // Side-view mode: falling rain streaks
        const x = Math.random() * width * 1.3 - width * 0.15;
        const y = initialProgress * height - height * 0.1;
        const size = config.size.min + Math.random() * (config.size.max - config.size.min);

        return new Particle(x, y, config.velocityX, config.velocityY, size, config.color, {
            streakLength: config.streakLength,
            alpha: 0.5 + Math.random() * 0.3,
            isTopDown: false
        });
    }

    spawnSnowParticle(width, height, initialProgress) {
        const config = this.effectConfig[WEATHER_TYPES.SNOW];

        // Top-down mode: snow appears as landing/settling flakes
        if (this.perspectiveMode === WEATHER_PERSPECTIVE.TOP_DOWN) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            const size = config.size.min + Math.random() * (config.size.max - config.size.min);

            return new Particle(x, y, 0, 0, size, config.color, {
                isTopDown: true,
                settlePhase: Math.random(), // Random starting phase
                pulseSpeed: 0.5 + Math.random() * 0.5,
                alpha: 0.5 + Math.random() * 0.4,
                lifetime: 2 + Math.random() * 3, // Snowflakes stay 2-5 seconds
                fadeOut: true
            });
        }

        // Side-view mode: drifting falling snow
        const x = Math.random() * width * 1.2 - width * 0.1;
        const y = initialProgress * height - height * 0.1;
        const size = config.size.min + Math.random() * (config.size.max - config.size.min);
        const [vxMin, vxMax] = config.velocityXRange;
        const vx = vxMin + Math.random() * (vxMax - vxMin);

        return new Particle(x, y, vx, config.velocityY, size, config.color, {
            swayPhase: Math.random() * Math.PI * 2,
            swayAmplitude: config.sway.amplitude,
            swayFrequency: config.sway.frequency,
            alpha: 0.7 + Math.random() * 0.3,
            isTopDown: false
        });
    }

    spawnDustParticle(width, height, initialProgress) {
        const config = this.effectConfig[WEATHER_TYPES.DUST];
        // Spawn from left side of screen
        const x = -50 + initialProgress * width * 0.3;
        const y = Math.random() * height;
        const size = config.size.min + Math.random() * (config.size.max - config.size.min);
        const [vyMin, vyMax] = config.velocityYRange;
        const vy = vyMin + Math.random() * (vyMax - vyMin);
        const color = config.colors[Math.floor(Math.random() * config.colors.length)];

        return new Particle(x, y, config.velocityX, vy, size, color, {
            turbulence: config.turbulence,
            turbulencePhase: Math.random() * Math.PI * 2,
            alpha: 0.4 + Math.random() * 0.4,
            fadeProgress: 0 // For fade-in effect
        });
    }

    spawnCloudParticle(width, height, initialProgress) {
        const config = this.effectConfig[this.activeEffect];
        const cloudImage = this.getRandomImage('clouds');

        // Spawn from left, distribute horizontally
        const x = -config.size.max * 0.5 + initialProgress * (width + config.size.max);

        // Distribution depends on effect: Fog covers everything, Clouds are mostly overhead
        const y = (this.activeEffect === WEATHER_TYPES.FOG)
            ? (Math.random() * height)
            : (Math.random() * height * 0.9);

        const size = config.size.min + Math.random() * (config.size.max - config.size.min);
        const alpha = config.alpha.min + Math.random() * (config.alpha.max - config.alpha.min);

        return new Particle(x, y, config.velocityX, config.velocityY, size, '#ffffff', {
            alpha,
            image: cloudImage,
            aspectRatio: cloudImage ? (cloudImage.width / cloudImage.height) : 1
        });
    }

    spawnLeafParticle(width, height, initialProgress) {
        const config = this.effectConfig[WEATHER_TYPES.LEAVES];
        const leafImage = this.getRandomImage('leaves');

        const x = Math.random() * width * 1.2 - width * 0.1;
        const y = initialProgress * height - height * 0.1;
        const size = config.size.min + Math.random() * (config.size.max - config.size.min);
        const [vxMin, vxMax] = config.velocityXRange;
        const vx = vxMin + Math.random() * (vxMax - vxMin);
        const [rotMin, rotMax] = [config.rotationSpeed.min, config.rotationSpeed.max];
        const rotationSpeed = rotMin + Math.random() * (rotMax - rotMin);

        // Apply color tint variation for leaves without images
        const tintColors = [
            { r: 255, g: 100, b: 50 },   // Orange-red
            { r: 255, g: 180, b: 0 },    // Golden
            { r: 200, g: 80, b: 30 },    // Brown-red
            { r: 180, g: 120, b: 40 }    // Brown
        ];
        const tint = tintColors[Math.floor(Math.random() * tintColors.length)];

        return new Particle(x, y, vx, config.velocityY, size, 'rgba(255,150,50,0.9)', {
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed,
            image: leafImage,
            tint,
            alpha: 0.8 + Math.random() * 0.2,
            swayPhase: Math.random() * Math.PI * 2,
            swayAmplitude: 20,
            swayFrequency: 0.002
        });
    }

    /**
     * Update all particles
     */
    update(currentTime) {
        if (this.activeEffect === WEATHER_TYPES.NONE || this.intensity === 0) {
            return;
        }

        const deltaTime = (currentTime - this.lastUpdateTime) / 1000; // Convert to seconds
        this.lastUpdateTime = currentTime;

        if (deltaTime > 0.1) return; // Skip huge time jumps

        const config = this.effectConfig[this.activeEffect];
        if (!config) return;

        // Update existing particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];

            // Apply effect-specific updates
            this.updateParticle(particle, deltaTime);

            // Check if particle is out of bounds
            if (this.isParticleOutOfBounds(particle)) {
                this.recycleParticle(particle);
                this.particles.splice(i, 1);
            }
        }

        // Spawn new particles to maintain density
        const targetCount = config.particleCount(this.intensity);
        const spawnCount = targetCount - this.particles.length;

        if (spawnCount > 0 && config.spawnRate) {
            const spawnProbability = config.spawnRate * deltaTime * Math.min(1, spawnCount / 10);
            if (Math.random() < spawnProbability) {
                this.spawnParticle(0);
            }
        }
    }

    /**
     * Apply effect-specific particle updates
     */
    updateParticle(particle, deltaTime) {
        switch (this.activeEffect) {
            case WEATHER_TYPES.SNOW:
                // Add horizontal sway to snow
                if (particle.data.swayPhase !== undefined) {
                    particle.data.swayPhase += particle.data.swayFrequency * deltaTime * 1000;
                    particle.vx = Math.sin(particle.data.swayPhase) * particle.data.swayAmplitude;
                }
                break;

            case WEATHER_TYPES.DUST:
                // Add turbulence to dust - more visible wave pattern
                if (particle.data.turbulence) {
                    particle.data.turbulencePhase += deltaTime * 4;
                    particle.vy = Math.sin(particle.data.turbulencePhase) * particle.data.turbulence;
                    // Also add some horizontal variation
                    particle.vx = this.effectConfig[WEATHER_TYPES.DUST].velocityX +
                        Math.cos(particle.data.turbulencePhase * 0.7) * 50;
                }
                // Fade in effect
                if (particle.data.fadeProgress !== undefined && particle.data.fadeProgress < 1) {
                    particle.data.fadeProgress += deltaTime * 2;
                    particle.alpha = particle.data.alpha * Math.min(1, particle.data.fadeProgress);
                }
                break;

            case WEATHER_TYPES.LEAVES:
                // Leaves tumble and sway as they fall
                particle.rotation += particle.rotationSpeed * deltaTime;
                // Add sway motion
                if (particle.data.swayPhase !== undefined) {
                    particle.data.swayPhase += particle.data.swayFrequency * deltaTime * 1000;
                    particle.vx += Math.sin(particle.data.swayPhase) * particle.data.swayAmplitude * deltaTime * 10;
                }
                // Occasional wind gusts
                if (Math.random() < 0.001) {
                    particle.vx += (Math.random() - 0.3) * 100;
                }
                break;
            case WEATHER_TYPES.RAIN_TOP:
                // Rain top particles have a fixed lifetime managed in spawnRainTopParticle
                break;
            case WEATHER_TYPES.EMBERS:
                // Embers float upwards and flicker
                if (particle.age >= particle.lifetime) {
                    particle.isDead = true;
                }
                // Add slight horizontal drift
                particle.vx += (Math.random() - 0.5) * 10 * deltaTime;
                break;
            case WEATHER_TYPES.BIRDS:
            case WEATHER_TYPES.BATS:
            case WEATHER_TYPES.CROWS:
            case WEATHER_TYPES.EAGLES:
            case WEATHER_TYPES.RATS:
            case WEATHER_TYPES.SPIDERS:
                // Smooth Wander Behavior
                // Instead of random jitter every frame (which looks like checking), we steer velocity.

                // Initialize wander angle if missing
                if (particle.data.wanderAngle === undefined) {
                    particle.data.wanderAngle = Math.random() * Math.PI * 2;
                }

                // Change wander angle slowly
                const jitter = particle.data.erratic ? 0.5 : 0.1; // Bats turn faster
                particle.data.wanderAngle += (Math.random() - 0.5) * jitter;

                // Calculate steering force
                const wanderSpeed = 10;
                const forceX = Math.cos(particle.data.wanderAngle) * wanderSpeed;
                const forceY = Math.sin(particle.data.wanderAngle) * wanderSpeed;

                // Apply steering to velocity
                particle.vx += forceX * deltaTime * 5;
                particle.vy += forceY * deltaTime * 5;

                // Speed limiting
                const maxSpeed = particle.data.maxSpeed || (particle.data.erratic ? 250 : 150);
                const currentSpeed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
                if (currentSpeed > maxSpeed) {
                    particle.vx = (particle.vx / currentSpeed) * maxSpeed;
                    particle.vy = (particle.vy / currentSpeed) * maxSpeed;
                }

                // Flocking vertical oscillation (retain detailed movement)
                if (particle.data.flock) {
                    particle.vy += Math.sin(particle.age * 2) * 20 * deltaTime;
                }

                // Soaring behavior (Eagles) - Maintain speed, slow turning
                if (particle.data.soar) {
                    particle.vx = particle.data.baseVx + Math.sin(particle.age * 0.5) * 20;
                    particle.vy = Math.sin(particle.age * 0.8) * 15;
                }

                // Ground animals constraints
                if (particle.data.ground) {
                    // Check for wall collisions if we have wall data
                    if (this.walls.length > 0) {
                        const nextX = particle.x + particle.vx * deltaTime;
                        const nextY = particle.y + particle.vy * deltaTime;

                        for (const wall of this.walls) {
                            // Only movement-blocking walls
                            if (wall.move === 0) continue;

                            // Check intersection with wall segment
                            if (this.lineIntersect(particle.x, particle.y, nextX, nextY, wall.c[0], wall.c[1], wall.c[2], wall.c[3])) {
                                // Hit a wall! 
                                // Flip direction and pick new wander angle
                                particle.vx *= -1;
                                particle.vy *= -1;
                                particle.data.wanderAngle = Math.atan2(particle.vy, particle.vx);

                                // Small nudge to prevent getting stuck
                                particle.x += particle.vx * deltaTime * 2;
                                particle.y += particle.vy * deltaTime * 2;
                                break;
                            }
                        }
                    }

                    // Keep them near the bottom of the screen (Legacy side-view fallback)
                    const groundLevel = this.viewport.height * 0.9;
                    if (particle.y > groundLevel) {
                        particle.vy -= 100 * deltaTime; // Push up
                    } else if (particle.y < groundLevel - 50) {
                        particle.vy += 100 * deltaTime; // Push down
                    }

                    // Main movement is horizontal
                    particle.vy *= 0.9; // Dampen vertical
                }
                break;
        }

        // Apply erratic movement for bats/insects
        if (particle.data.erratic) {
            particle.vx += (Math.random() - 0.5) * 50;
            particle.vy += (Math.random() - 0.5) * 50;

            // Dampen excessive speed
            particle.vx *= 0.95;
            particle.vy *= 0.95;

            // Keep within reasonable bounds
            const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
            if (speed > 400) {
                particle.vx = (particle.vx / speed) * 400;
                particle.vy = (particle.vy / speed) * 400;
            }
        }

        // Apply flocking behavior (gentle alignment/cohesion)
        if (particle.data.flock) {
            particle.vy += Math.sin(particle.age * 2) * 2; // Gentle sine wave vertical motion
        }

        particle.update(deltaTime);
    }

    /**
     * Check if particle is outside viewport bounds or has expired
     */
    isParticleOutOfBounds(particle) {
        // Top-down particles expire based on lifetime
        if (particle.data.isTopDown && particle.lifetime !== Infinity) {
            return particle.age >= particle.lifetime;
        }
        // Effects with finite lifetimes
        if ((this.activeEffect === WEATHER_TYPES.RAIN_TOP || this.activeEffect === WEATHER_TYPES.EMBERS) && particle.lifetime !== Infinity) {
            if (particle.age >= particle.lifetime) return true;
        }

        const { width, height } = this.viewport;
        const margin = Math.max(200, particle.size);

        // For embers, they should disappear when they go off the top
        if (this.activeEffect === WEATHER_TYPES.EMBERS) {
            return particle.y < -margin;
        }
        // For ground animals, they should disappear if they go too far left/right
        if (particle.data.ground) {
            return particle.x < -margin || particle.x > width + margin;
        }

        return (
            particle.x < -margin ||
            particle.x > width + margin ||
            particle.y < -margin ||
            particle.y > height + margin
        );
    }

    /**
     * Helper to check if two line segments intersect
     */
    lineIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
        const det = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
        if (det === 0) return false;

        const lambda = ((y4 - y3) * (x4 - x1) + (x3 - x4) * (y4 - y1)) / det;
        const gamma = ((y1 - y2) * (x4 - x1) + (x1 - x2) * (y4 - y1)) / det;
        return (0 < lambda && lambda < 1) && (0 < gamma && gamma < 1);
    }

    /**
     * Render all particles
     */
    render(ctx, gridSize = 40, offsetX = 0, offsetY = 0) {
        if (this.activeEffect === WEATHER_TYPES.NONE || this.intensity === 0 || this.particles.length === 0) {
            return;
        }

        ctx.save();

        // Sort particles by size for proper layering (clouds)
        if (this.activeEffect === WEATHER_TYPES.CLOUDS || this.activeEffect === WEATHER_TYPES.FOG) {
            this.particles.sort((a, b) => a.size - b.size);
        }

        for (const particle of this.particles) {
            this.renderParticle(ctx, particle);
        }

        ctx.restore();
    }

    // ==================== MULTI-EFFECT UPDATE/RENDER ====================

    /**
     * Update all active effects (multi-effect mode)
     */
    updateAllEffects(currentTime) {
        const deltaTime = (currentTime - this.lastUpdateTime) / 1000;
        this.lastUpdateTime = currentTime;

        if (deltaTime > 0.1) return; // Skip huge time jumps

        // Update each active effect
        this.activeEffects.forEach((settings, effectType) => {
            this.updateEffectParticles(effectType, settings, deltaTime);
        });
    }

    /**
     * Update particles for a specific effect
     */
    updateEffectParticles(effectType, settings, deltaTime) {
        const config = this.effectConfig[effectType];
        if (!config) return;

        const particles = this.particlesByEffect.get(effectType) || [];

        // Temporarily set context for update methods
        const prevActiveEffect = this.activeEffect;
        const prevPerspective = this.perspectiveMode;
        this.activeEffect = effectType;
        this.perspectiveMode = settings.perspective || WEATHER_PERSPECTIVE.SIDE_VIEW;

        // Update existing particles
        for (let i = particles.length - 1; i >= 0; i--) {
            const particle = particles[i];

            // Dynamic size scaling: update size if scale changed
            // We use originalSize to prevent compounding duplications
            if (particle.data.originalSize) {
                particle.size = particle.data.originalSize * settings.scale;
            } else {
                // Determine original size if missing (for legacy or just-spawned particles)
                // If it was just spawned with scale applied, retrieve original size
                // If it's a legacy particle without data.scale, assume current size is original
                const appliedScale = particle.data.scale || 1.0;
                particle.data.originalSize = particle.size / appliedScale;
                particle.size = particle.data.originalSize * settings.scale;
            }
            // Update stored scale to match current
            particle.data.scale = settings.scale;

            this.updateParticle(particle, deltaTime);

            if (this.isParticleOutOfBounds(particle)) {
                const pool = this.particlePoolsByEffect.get(effectType) || [];
                pool.push(particle);
                this.particlePoolsByEffect.set(effectType, pool);
                particles.splice(i, 1);
            }
        }

        // Spawn new particles to maintain density
        const targetCount = config.particleCount(settings.intensity);
        const spawnCount = targetCount - particles.length;

        if (spawnCount > 0 && config.spawnRate) {
            // For slow-spawning effects like active clouds/fog, boost spawn rate if we're far behind target
            // This helps intensity changes feel more responsive
            let spawnProbability = config.spawnRate * deltaTime;

            // If we have a massive deficit (e.g. intensity slider jumped up), increase spawn rate
            if (spawnCount > 10) {
                spawnProbability *= Math.min(10, spawnCount / 5); // Boost up to 10x
            }

            // Ensure we don't spawn too many per frame to avoid lag spikes
            // Boost max spawn rate for heavy effects like rain top to make intensity changes instant
            const maxSpawnPerFrame = effectType === WEATHER_TYPES.RAIN_TOP ? 100 : (spawnCount > 20 ? 15 : 5);
            let spawnedThisFrame = 0;

            // Try to spawn based on probability, but allow multiple spawns if needed and probability > 1
            while ((spawnProbability > 0 || spawnedThisFrame === 0) && spawnedThisFrame < maxSpawnPerFrame) {
                if (Math.random() < spawnProbability || (spawnProbability > 1 && spawnedThisFrame < Math.floor(spawnProbability))) {
                    const newParticle = this.spawnEffectParticle(effectType, 0);
                    if (newParticle && particles.length < this.maxParticlesPerEffect) {
                        particles.push(newParticle);
                    }
                    spawnedThisFrame++;
                } else {
                    break;
                }
                spawnProbability -= 1; // Decrease probability "credit"
            }
        }

        // Restore context
        this.activeEffect = prevActiveEffect;
        this.perspectiveMode = prevPerspective;

        this.particlesByEffect.set(effectType, particles);
    }

    /**
     * Render all active effects (multi-effect mode)
     */
    renderAllEffects(ctx, gridSize = 40, offsetX = 0, offsetY = 0) {
        if (this.activeEffects.size === 0) {
            // Fall back to legacy single-effect render
            return this.render(ctx, gridSize, offsetX, offsetY);
        }

        ctx.save();

        // Define render order: fog/clouds first (background), then weather, then leaves
        const renderOrder = [
            WEATHER_TYPES.FOG,
            WEATHER_TYPES.CLOUDS,
            WEATHER_TYPES.DUST,
            WEATHER_TYPES.RAIN,
            WEATHER_TYPES.SNOW,
            WEATHER_TYPES.LEAVES,
            WEATHER_TYPES.RAIN_TOP, // Render rain top after rain/snow
            WEATHER_TYPES.EMBERS,     // Render embers
            WEATHER_TYPES.BIRDS,      // Render animals last
            WEATHER_TYPES.BATS,
            WEATHER_TYPES.CROWS,
            WEATHER_TYPES.EAGLES,
            WEATHER_TYPES.RATS,
            WEATHER_TYPES.SPIDERS
        ];

        // Render effects in order
        for (const effectType of renderOrder) {
            if (!this.activeEffects.has(effectType)) continue;

            const particles = this.particlesByEffect.get(effectType) || [];
            if (particles.length === 0) continue;

            const settings = this.activeEffects.get(effectType);

            // Determine if this effect should follow the camera (screen-space) 
            // vs being pinned to the map (map-space)
            const isScreenSpace = [
                WEATHER_TYPES.RAIN,
                WEATHER_TYPES.SNOW,
                WEATHER_TYPES.FOG,
                WEATHER_TYPES.CLOUDS,
                WEATHER_TYPES.RAIN_TOP,
                WEATHER_TYPES.EMBERS,
                WEATHER_TYPES.DUST
            ].includes(effectType);

            // Temporarily set context for render methods
            const prevActiveEffect = this.activeEffect;
            const prevPerspective = this.perspectiveMode;
            this.activeEffect = effectType;
            this.perspectiveMode = settings.perspective || WEATHER_PERSPECTIVE.SIDE_VIEW;

            // Sort clouds/fog by size for proper layering
            if (effectType === WEATHER_TYPES.CLOUDS || effectType === WEATHER_TYPES.FOG) {
                particles.sort((a, b) => a.size - b.size);
            }

            if (isScreenSpace) {
                ctx.save();
                // Reset transform to screen space for global atmospheric overlays
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                for (const particle of particles) {
                    this.renderParticle(ctx, particle);
                }
                ctx.restore();
            } else {
                // Standard map-space rendering
                for (const particle of particles) {
                    this.renderParticle(ctx, particle);
                }
            }

            // Restore context
            this.activeEffect = prevActiveEffect;
            this.perspectiveMode = prevPerspective;
        }

        ctx.restore();
    }

    // ==================== END MULTI-EFFECT UPDATE/RENDER ====================

    /**
     * Render a single particle based on effect type
     */
    renderParticle(ctx, particle) {
        ctx.save();
        ctx.globalAlpha = particle.alpha;

        switch (this.activeEffect) {
            case WEATHER_TYPES.RAIN:
                this.renderRainParticle(ctx, particle);
                break;
            case WEATHER_TYPES.SNOW:
                this.renderSnowParticle(ctx, particle);
                break;
            case WEATHER_TYPES.DUST:
                this.renderDustParticle(ctx, particle);
                break;
            case WEATHER_TYPES.CLOUDS:
            case WEATHER_TYPES.FOG:
                this.renderCloudParticle(ctx, particle);
                break;
            case WEATHER_TYPES.LEAVES:
                this.renderLeafParticle(ctx, particle);
                break;
            case WEATHER_TYPES.RAIN_TOP:
                this.renderRainTopParticle(ctx, particle);
                break;
            case WEATHER_TYPES.BIRDS:
            case WEATHER_TYPES.BATS:
            case WEATHER_TYPES.CROWS:
            case WEATHER_TYPES.EAGLES:
            case WEATHER_TYPES.RATS:
            case WEATHER_TYPES.SPIDERS:
                this.renderAnimalParticle(ctx, particle);
                break;
            case WEATHER_TYPES.EMBERS:
                this.renderEmberParticle(ctx, particle);
                break;
        }

        ctx.restore();
    }

    renderRainParticle(ctx, particle) {
        // Top-down mode: render as expanding ripple
        if (particle.data.isTopDown) {
            const rippleProgress = particle.age / particle.lifetime;
            const currentSize = particle.size + (particle.data.maxRippleSize - particle.size) * rippleProgress;
            const alpha = particle.data.alpha * (1 - rippleProgress * 0.8); // Fade out as ripple expands

            ctx.globalAlpha = alpha;
            ctx.strokeStyle = 'rgba(174, 194, 224, 0.8)';
            ctx.lineWidth = 1.5;

            // Outer ripple ring
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, currentSize, 0, Math.PI * 2);
            ctx.stroke();

            // Inner ripple ring (smaller, fading faster)
            if (rippleProgress < 0.6) {
                ctx.globalAlpha = alpha * 0.6;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, currentSize * 0.6, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Center splash dot
            if (rippleProgress < 0.3) {
                ctx.globalAlpha = alpha * (1 - rippleProgress / 0.3);
                ctx.fillStyle = 'rgba(200, 220, 255, 0.8)';
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            return;
        }

        // Side-view mode: falling rain streak
        const streakLength = particle.data.streakLength || 25;

        // Create gradient for rain streak
        const gradient = ctx.createLinearGradient(
            particle.x, particle.y,
            particle.x + particle.vx * 0.015, particle.y - streakLength
        );
        gradient.addColorStop(0, 'rgba(174, 194, 224, 0)');
        gradient.addColorStop(0.3, particle.color);
        gradient.addColorStop(1, 'rgba(200, 220, 255, 0.9)');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = particle.size;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(particle.x + particle.vx * 0.015, particle.y - streakLength);
        ctx.stroke();
    }

    renderSnowParticle(ctx, particle) {
        // Top-down mode: settled/landing snowflakes
        if (particle.data.isTopDown) {
            const lifeProgress = particle.age / particle.lifetime;
            let alpha = particle.data.alpha;

            // Fade in at start, fade out at end
            if (lifeProgress < 0.1) {
                alpha *= lifeProgress / 0.1;
            } else if (lifeProgress > 0.7) {
                alpha *= 1 - (lifeProgress - 0.7) / 0.3;
            }

            // Gentle pulse effect
            const pulse = 1 + Math.sin(particle.data.settlePhase + particle.age * particle.data.pulseSpeed * Math.PI * 2) * 0.1;
            const displaySize = particle.size * pulse;

            ctx.globalAlpha = alpha;

            // Draw snowflake with crystalline pattern
            const gradient = ctx.createRadialGradient(
                particle.x, particle.y, 0,
                particle.x, particle.y, displaySize
            );
            gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            gradient.addColorStop(0.3, 'rgba(240, 248, 255, 0.9)');
            gradient.addColorStop(0.7, 'rgba(220, 240, 255, 0.5)');
            gradient.addColorStop(1, 'rgba(200, 230, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, displaySize * 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Add subtle sparkle for larger flakes
            if (particle.size > 4 && Math.sin(particle.age * 10) > 0.7) {
                ctx.globalAlpha = alpha * 0.8;
                ctx.fillStyle = 'rgba(255, 255, 255, 1)';
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, 1, 0, Math.PI * 2);
                ctx.fill();
            }
            return;
        }

        // Side-view mode: falling snowflakes with soft glow
        const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, particle.size
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    renderDustParticle(ctx, particle) {
        const alpha = particle.data.alpha || particle.alpha;
        ctx.globalAlpha = alpha;

        // Create soft dust particle with blur effect
        const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, particle.size
        );

        // Extract color components for gradient
        const baseColor = particle.color.replace(/[\d.]+\)$/, '');
        gradient.addColorStop(0, baseColor + (alpha * 0.8) + ')');
        gradient.addColorStop(0.4, baseColor + (alpha * 0.5) + ')');
        gradient.addColorStop(1, baseColor + '0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    renderCloudParticle(ctx, particle) {
        const alpha = particle.data.alpha || particle.alpha;
        ctx.globalAlpha = alpha;

        // Use image if available
        if (particle.data.image) {
            const img = particle.data.image;
            const aspectRatio = particle.data.aspectRatio || 1;
            const width = particle.size;
            const height = particle.size / aspectRatio;

            ctx.drawImage(
                img,
                particle.x - width / 2,
                particle.y - height / 2,
                width,
                height
            );
        } else {
            // Fallback: Draw procedural cloud shape
            this.renderProceduralCloud(ctx, particle);
        }
    }

    renderProceduralCloud(ctx, particle) {
        const numCircles = 7;
        const baseSize = particle.size;

        for (let i = 0; i < numCircles; i++) {
            const angle = (i / numCircles) * Math.PI * 2;
            const offset = baseSize * 0.25;
            const x = particle.x + Math.cos(angle) * offset;
            const y = particle.y + Math.sin(angle) * offset * 0.5;
            const size = baseSize * (0.3 + (i % 3) * 0.1);

            const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
            gradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
            gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    renderLeafParticle(ctx, particle) {
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);

        const alpha = particle.data.alpha || particle.alpha;
        ctx.globalAlpha = alpha;

        // Use image if available
        if (particle.data.image) {
            const img = particle.data.image;
            const size = particle.size;

            // Apply tint by drawing with composite operation
            ctx.drawImage(
                img,
                -size / 2,
                -size / 2,
                size,
                size
            );
        } else {
            // Fallback: Draw procedural leaf
            this.renderProceduralLeaf(ctx, particle);
        }
    }

    renderProceduralLeaf(ctx, particle) {
        const size = particle.size;
        const tint = particle.data.tint || { r: 255, g: 150, b: 50 };

        // Main leaf body
        ctx.fillStyle = `rgba(${tint.r}, ${tint.g}, ${tint.b}, 0.9)`;
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.bezierCurveTo(size / 2, -size / 4, size / 2, size / 4, 0, size / 2);
        ctx.bezierCurveTo(-size / 2, size / 4, -size / 2, -size / 4, 0, -size / 2);
        ctx.fill();

        // Leaf vein
        ctx.strokeStyle = `rgba(${Math.max(0, tint.r - 60)}, ${Math.max(0, tint.g - 40)}, ${Math.max(0, tint.b - 30)}, 0.6)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.lineTo(0, size / 2);
        ctx.stroke();

        // Side veins
        for (let i = 0; i < 3; i++) {
            const y = -size / 4 + i * (size / 4);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(size / 4, y - size / 8);
            ctx.moveTo(0, y);
            ctx.lineTo(-size / 4, y - size / 8);
            ctx.stroke();
        }
    }


    // ==================== NEW ANIMAL & EFFECT IMPLEMENTATIONS ====================

    spawnAnimalParticle(effectType, width, height, initialProgress) {
        const config = this.effectConfig[effectType];
        let imageType = effectType; // Default to effect name (birds, bats, etc.)

        // Handle specific image mappings or random selection if needed
        const image = this.getRandomImage(imageType);

        const x = Math.random() * width * 1.2 - width * 0.1;
        const y = Math.random() * height * 0.8 + height * 0.1;

        const size = config.size.min + Math.random() * (config.size.max - config.size.min);

        const [vxMin, vxMax] = config.velocityXRange;
        const vx = vxMin + Math.random() * (vxMax - vxMin);

        const [vyMin, vyMax] = config.velocityYRange;
        const vy = vyMin + Math.random() * (vyMax - vyMin);

        return new Particle(x, y, vx, vy, size, '#ffffff', {
            image,
            effectType,
            rotation: 0,
            rotationSpeed: 0,
            alpha: 1,
            erratic: config.erratic || false,
            flock: config.flock || false,
            soar: config.soar || false,
            ground: config.ground || false,
            aspectRatio: image ? (image.width / image.height) : 1,
            animOffset: Math.random() * 10 // Unique offset for each animal
        });
    }

    renderAnimalParticle(ctx, particle) {
        const alpha = particle.data.alpha || particle.alpha;
        ctx.globalAlpha = alpha;

        ctx.save();
        ctx.translate(particle.x, particle.y);

        // Flip sprite if moving left (assuming simplified side-view sprites)
        if (particle.vx < 0) {
            ctx.scale(-1, 1);
        }

        // Add tilt based on vertical movement
        const tilt = particle.vy * 0.002;
        ctx.rotate(tilt);

        // Frame-based Animation Logic
        const config = this.effectConfig[particle.data.effectType];
        const assets = WEATHER_ASSETS[particle.data.effectType];
        let currentImage = particle.data.image;

        if (config && config.animationSpeed > 0 && assets && assets.length > 1) {
            const frameIndex = Math.floor((particle.age + particle.data.animOffset) * config.animationSpeed) % assets.length;
            const assetPath = assets[frameIndex];
            currentImage = this.imageCache.get(assetPath) || currentImage;
        }

        if (currentImage) {
            const width = particle.size;
            // Recalculate aspect ratio based on current frame if available
            const aspectRatio = currentImage.width / currentImage.height;
            const height = particle.size / (aspectRatio || 1);

            // Procedural movement polish
            if (!particle.data.ground && !particle.data.soar) {
                // Fly-flap: slight vertical scale oscillation for aerial effects
                const flap = 0.8 + Math.sin((particle.age + particle.data.animOffset) * 15) * 0.2;
                ctx.scale(1, flap);
            } else if (particle.data.ground) {
                // Scuttle-wobble: slight rotation oscillation for ground animals
                const wobble = Math.sin((particle.age + particle.data.animOffset) * 20) * 0.15;
                ctx.rotate(wobble);
            }

            ctx.drawImage(currentImage, -width / 2, -height / 2, width, height);
        } else {
            // Fallback shape
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    spawnRainTopParticle(width, height, initialProgress) {
        const config = this.effectConfig[WEATHER_TYPES.RAIN_TOP];

        // 70% chance of a falling streak, 30% chance of a splash
        const isStreak = Math.random() > 0.3;

        if (isStreak) {
            // Pick a random target landing point anywhere on the map
            const tx = Math.random() * width;
            const ty = Math.random() * height;

            const centerX = width / 2;
            const centerY = height / 2;

            // Perspective: Spawn offset depends on distance from center
            // Drops at edges fall inward more steeply
            const perspectiveFactor = 0.5 + Math.random() * 0.5; // Altitude variation
            const sx = tx + (tx - centerX) * perspectiveFactor;
            const sy = ty + (ty - centerY) * perspectiveFactor;

            // Calculate velocity to hit target in given lifetime
            const lifetime = config.lifetime.min + Math.random() * (config.lifetime.max - config.lifetime.min);
            const vx = (tx - sx) / lifetime;
            const vy = (ty - sy) / lifetime;

            const size = config.size.min + Math.random() * (config.size.max - config.size.min);

            return new Particle(sx, sy, vx, vy, size, config.color, {
                type: 'streak',
                image: this.imageCache.get('/assets/weather/rain/rain.webp'),
                lifetime: lifetime,
                fadeIn: 0.05,
                fadeOut: 0.1
            });
        } else {
            // Splash on the ground
            const x = Math.random() * width;
            const y = Math.random() * height;
            const size = config.splashSize.min + Math.random() * (config.splashSize.max - config.splashSize.min);

            return new Particle(x, y, 0, 0, size, config.color, {
                type: 'splash',
                image: this.imageCache.get('/assets/weather/rain/drop.webp'),
                lifetime: config.splashLifetime,
                alpha: 0.6
            });
        }
    }

    renderRainTopParticle(ctx, particle) {
        if (!particle.data.image) return;

        let alpha = particle.alpha;
        if (particle.data.fadeIn && particle.age < particle.data.fadeIn) {
            alpha *= (particle.age / particle.data.fadeIn);
        } else if (particle.data.fadeOut && particle.age > particle.lifetime - particle.data.fadeOut) {
            alpha *= (particle.lifetime - particle.age) / particle.data.fadeOut;
        }

        ctx.globalAlpha = Math.max(0, alpha);
        ctx.save();
        ctx.translate(particle.x, particle.y);

        if (particle.data.type === 'streak') {
            // Perspective stretching: face velocity direction
            const angle = Math.atan2(particle.vy, particle.vx);
            ctx.rotate(angle);

            // Shrink as it "falls" towards the center/ground
            const lifeProgress = particle.age / particle.lifetime;
            const scale = 1.0 - (lifeProgress * 0.7); // Shrink to 30% size

            const w = particle.size * scale;
            const h = particle.size * 3 * scale; // Stretched height

            ctx.drawImage(particle.data.image, -w / 2, -h / 2, w, h);
        } else {
            // Ground splash
            const lifeProgress = particle.age / particle.lifetime;
            const scale = 1.0 + lifeProgress; // Expand slightly
            const w = particle.size * scale;
            const h = particle.size * scale;

            ctx.globalAlpha *= (1.0 - lifeProgress); // Fade out
            ctx.drawImage(particle.data.image, -w / 2, -h / 2, w, h);
        }

        ctx.restore();
    }


    spawnEmberParticle(width, height, initialProgress) {
        const config = this.effectConfig[WEATHER_TYPES.EMBERS];

        const x = Math.random() * width;
        const y = initialProgress ? (initialProgress * height) : (height + 10);

        const size = config.size.min + Math.random() * (config.size.max - config.size.min);
        const [vxMin, vxMax] = config.velocityXRange;
        const vx = vxMin + Math.random() * (vxMax - vxMin);
        const vy = config.velocityY - Math.random() * 20;

        return new Particle(x, y, vx, vy, size, config.color, {
            lifetime: 2 + Math.random() * 2,
            alpha: 1,
            flicker: true,
            flickerSpeed: 0.1 + Math.random() * 0.2
        });
    }

    renderEmberParticle(ctx, particle) {
        let alpha = particle.alpha;

        if (particle.age > particle.lifetime - 1) {
            alpha *= (particle.lifetime - particle.age);
        }

        if (particle.data.flicker) {
            alpha *= 0.7 + Math.sin(particle.age * 20) * 0.3;
        }

        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = particle.color;

        // Glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'orange';

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    }
}
