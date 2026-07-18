/**
 * Draw morphed map regions for building entry zones
 * Includes: morph image and fade transition support
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Object} loadedMorphMaps - Cached morphed map images
 * @param {Object} morphTransitions - Zone transition states { zoneId: { opacity } }
 */
export const drawMorphedMapRegions = (ctx, state, loadedMorphMaps, morphTransitions = {}) => {
    const { levelsPanel, mapZones, gridConfiguration, zoomScale, panOffsetX, panOffsetY } = state;

    const activeMorphZones = levelsPanel?.activeMorphZones || {};
    const buildingEntryZones = mapZones?.buildingEntryZones || [];

    // Include zones that are fading out (in morphTransitions but not in activeMorphZones)
    const allZoneIds = new Set([
        ...Object.keys(activeMorphZones),
        ...Object.keys(morphTransitions).filter(id => morphTransitions[id]?.opacity > 0)
    ]);

    if (allZoneIds.size === 0) return;

    const gc = gridConfiguration || {};
    const offsetX = gc.gridOffsetX || 0;
    const offsetY = gc.gridOffsetY || 0;
    const scaleX = gc.scaleFactorX || 1;
    const scaleY = gc.scaleFactorY || 1;

    ctx.save();
    ctx.translate(panOffsetX, panOffsetY);
    ctx.scale(zoomScale, zoomScale);

    allZoneIds.forEach(zoneId => {
        const zone = buildingEntryZones.find(z => z._id === zoneId);
        if (!zone || !zone.targetMap) return;

        const morphMap = loadedMorphMaps[zone.targetMap];
        if (!morphMap || !morphMap.complete) return;

        const region = zone.morphRegion;
        if (!region) return;

        // Get transition opacity (default 1.0 if no transition data)
        const transition = morphTransitions[zoneId];
        const opacity = transition?.opacity ?? 1.0;
        if (opacity <= 0) return;

        // Scale morph region from world coords to rendered canvas coords
        const minX = offsetX + Math.min(region.startX, region.endX) * scaleX;
        const maxX = offsetX + Math.max(region.startX, region.endX) * scaleX;
        const minY = offsetY + Math.min(region.startY, region.endY) * scaleY;
        const maxY = offsetY + Math.max(region.startY, region.endY) * scaleY;
        const clipW = maxX - minX;
        const clipH = maxY - minY;

        ctx.save();

        // Create clipping region in scaled canvas space
        ctx.beginPath();
        ctx.rect(minX, minY, clipW, clipH);
        ctx.clip();

        // Apply fade transition opacity
        ctx.globalAlpha = opacity;

        // Draw the full morph map at the SAME rendered size as the base map
        const renderedW = scaleX * (gc.mapPixelWidth || 1920);
        const renderedH = scaleY * (gc.mapPixelHeight || 1080);
        ctx.drawImage(morphMap, offsetX, offsetY, renderedW, renderedH);

        ctx.restore();
    });

    ctx.restore();
};
