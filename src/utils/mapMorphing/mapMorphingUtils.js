/**
 * Map Morphing Utilities
 * Handles loading, caching, and compositing map layers for building entry zones
 */

/**
 * Preload and cache a map image
 * @param {string} mapUrl - URL/path to the map image
 * @returns {Promise<HTMLImageElement>} - Loaded image element
 */
export const preloadMapLayer = (mapUrl) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (error) => reject(new Error(`Failed to load map layer: ${mapUrl}`));
        img.src = mapUrl;
    });
};

/**
 * Create a morphed canvas by compositing base map with roof-off region
 * @param {HTMLImageElement} baseMapImage - Base map image (roof-on)
 * @param {HTMLImageElement} roofOffMapImage - Roof-off map image
 * @param {Object} morphRegion - Region to morph { startX, startY, endX, endY }
 * @param {number} canvasWidth - Canvas width
 * @param {number} canvasHeight - Canvas height
 * @param {number} opacity - Opacity for the morphed region (0-1), for fade transitions
 * @returns {HTMLCanvasElement} - Canvas with morphed result
 */
export const createMorphedCanvas = (
    baseMapImage,
    roofOffMapImage,
    morphRegion,
    canvasWidth,
    canvasHeight,
    opacity = 1.0
) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');

    // Draw the full base map
    ctx.drawImage(baseMapImage, 0, 0, canvasWidth, canvasHeight);

    // Calculate morph region bounds  
    const minX = Math.min(morphRegion.startX, morphRegion.endX);
    const minY = Math.min(morphRegion.startY, morphRegion.endY);
    const maxX = Math.max(morphRegion.startX, morphRegion.endX);
    const maxY = Math.max(morphRegion.startY, morphRegion.endY);
    const width = maxX - minX;
    const height = maxY - minY;

    // Set opacity for fade transition
    ctx.globalAlpha = opacity;

    // Draw the roof-off region on top
    // We're drawing from the same coordinates on the roof-off map
    // because both maps are the same size
    ctx.drawImage(
        roofOffMapImage,
        minX, minY, width, height, // Source coordinates on roof-off map
        minX, minY, width, height  // Destination coordinates on canvas
    );

    // Reset opacity
    ctx.globalAlpha = 1.0;

    return canvas;
};

/**
 * Get morph region bounds in canvas pixel coordinates
 * @param {Object} zone - Building entry zone with morphRegion
 * @param {Object} gridConfig - Grid configuration
 * @returns {Object} - { startX, startY, endX, endY } in canvas pixels
 */
export const getMorphRegionBounds = (zone, gridConfig) => {
    const { morphRegion } = zone;

    // For now, we assume morphRegion coordinates are already in canvas pixel space
    // This may need adjustment based on how coordinates are stored
    return {
        startX: morphRegion.startX,
        startY: morphRegion.startY,
        endX: morphRegion.endX,
        endY: morphRegion.endY
    };
};

/**
 * Validate that morph region fits within map bounds
 * @param {Object} region - { startX, startY, endX, endY }
 * @param {Object} mapDimensions - { width, height }
 * @returns {boolean} - True if valid
 */
export const validateMorphRegion = (region, mapDimensions) => {
    const minX = Math.min(region.startX, region.endX);
    const minY = Math.min(region.startY, region.endY);
    const maxX = Math.max(region.startX, region.endX);
    const maxY = Math.max(region.startY, region.endY);

    return (
        minX >= 0 &&
        minY >= 0 &&
        maxX <= mapDimensions.width &&
        maxY <= mapDimensions.height
    );
};

/**
 * Cache a morphed layer for performance
 * @param {Object} cache - Map layer cache object
 * @param {string} zoneId - Zone ID
 * @param {HTMLCanvasElement} canvas - Morphed canvas
 */
export const cacheMorphedLayer = (cache, zoneId, canvas) => {
    cache[`morphed_${zoneId}`] = canvas;
};

/**
 * Get cached morphed layer
 * @param {Object} cache - Map layer cache object
 * @param {string} zoneId - Zone ID
 * @returns {HTMLCanvasElement|null} - Cached canvas or null
 */
export const getCachedMorphedLayer = (cache, zoneId) => {
    return cache[`morphed_${zoneId}`] || null;
};

/**
 * Clear morphed layer from cache
 * @param {Object} cache - Map layer cache object
 * @param {string} zoneId - Zone ID
 */
export const clearMorphedLayer = (cache, zoneId) => {
    delete cache[`morphed_${zoneId}`];
};
