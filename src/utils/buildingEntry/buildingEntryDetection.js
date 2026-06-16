/**
 * Building Entry Detection Utilities
 * Handles token position detection for building entry zones
 */

import { isPointInRectZone, isPointInPolygon, canvasToMapCoords } from '../wallDrawing/wallDrawingUtils';

/**
 * Check if a token position is inside a building entry zone's trigger area
 * Zone coordinates are stored in map-data space (resolution-independent).
 * Token positions are converted to map-data space for comparison.
 * @param {Object} tokenPosition - { gridX, gridY } or { x, y } in canvas pixels
 * @param {Object} zone - Building entry zone (coordinates in map-data space)
 * @param {boolean} useGrid - True if position is in grid coordinates
 * @param {Object} gridConfig - Grid configuration (needed if useGrid is true)
 * @param {Object} mapDataDimensions - Map data dimensions for coordinate conversion
 * @returns {boolean} - True if token is in zone
 */
export const isTokenInBuildingZone = (tokenPosition, zone, useGrid = true, gridConfig = null, mapDataDimensions = null) => {
    let x, y;

    if (useGrid && gridConfig) {
        // Convert grid coordinates to world/canvas pixel coordinates
        const worldX = tokenPosition.gridX * gridConfig.gridCellSize + gridConfig.gridOffsetX;
        const worldY = tokenPosition.gridY * gridConfig.gridCellSize + gridConfig.gridOffsetY;

        // Convert world coordinates to map-data coordinates for comparison with zone data
        const mapCoords = canvasToMapCoords(
            worldX, worldY,
            mapDataDimensions,
            gridConfig.gridCellSize,
            gridConfig.gridOffsetX || 0,
            gridConfig.gridOffsetY || 0,
            gridConfig
        );
        x = mapCoords.x;
        y = mapCoords.y;
    } else {
        // If raw pixel coordinates are provided, try to convert to map-data space
        if (mapDataDimensions && gridConfig) {
            const mapCoords = canvasToMapCoords(
                tokenPosition.x, tokenPosition.y,
                mapDataDimensions,
                gridConfig.gridCellSize || 50,
                gridConfig.gridOffsetX || 0,
                gridConfig.gridOffsetY || 0,
                gridConfig
            );
            x = mapCoords.x;
            y = mapCoords.y;
        } else {
            x = tokenPosition.x;
            y = tokenPosition.y;
        }
    }

    // Check if point is in the trigger zone (zone coords are in map-data space)
    if (zone.shape === 'rectangle') {
        return isPointInRectZone(x, y, zone);
    } else if (zone.shape === 'polygon') {
        return isPointInPolygon(x, y, zone.points);
    }

    return false;
};


/**
 * Check which building zones a token is currently in
 * @param {Object} tokenPosition - Token position
 * @param {Array} buildingZones - Array of building entry zones
 * @param {boolean} useGrid - True if position is in grid coordinates
 * @param {Object} gridConfig - Grid configuration
 * @returns {Array} - Array of zone IDs the token is in
 */
export const getActiveZonesForToken = (tokenPosition, buildingZones, useGrid = true, gridConfig = null) => {
    const activeZones = [];

    for (const zone of buildingZones) {
        if (isTokenInBuildingZone(tokenPosition, zone, useGrid, gridConfig)) {
            activeZones.push(zone._id);
        }
    }

    return activeZones;
};

/**
 * Detect zone transitions (entry/exit) for a token movement
 * @param {Object} previousPosition - Previous token position
 * @param {Object} currentPosition - Current token position
 * @param {Array} buildingZones - Array of building entry zones
 * @param {boolean} useGrid - True if positions are in grid coordinates
 * @param {Object} gridConfig - Grid configuration
 * @returns {Object} - { entered: [zoneIds], exited: [zoneIds] }
 */
export const detectZoneTransitions = (
    previousPosition,
    currentPosition,
    buildingZones,
    useGrid = true,
    gridConfig = null
) => {
    const previousZones = getActiveZonesForToken(previousPosition, buildingZones, useGrid, gridConfig);
    const currentZones = getActiveZonesForToken(currentPosition, buildingZones, useGrid, gridConfig);

    const entered = currentZones.filter(zoneId => !previousZones.includes(zoneId));
    const exited = previousZones.filter(zoneId => !currentZones.includes(zoneId));

    return { entered, exited };
};

/**
 * Get all tokens currently in a specific building zone
 * @param {string} zoneId - Zone ID
 * @param {Array} tokens - Array of token objects with position data
 * @param {Object} zone - Building entry zone
 * @param {boolean} useGrid - True if token positions are in grid coordinates
 * @param {Object} gridConfig - Grid configuration
 * @returns {Array} - Array of token IDs in the zone
 */
export const getTokensInZone = (zoneId, tokens, zone, useGrid = true, gridConfig = null) => {
    const tokensInZone = [];

    for (const token of tokens) {
        const position = useGrid
            ? { gridX: token.gridX, gridY: token.gridY }
            : { x: token.x, y: token.y };

        if (isTokenInBuildingZone(position, zone, useGrid, gridConfig)) {
            tokensInZone.push(token.id);
        }
    }

    return tokensInZone;
};

/**
 * Check if a zone should be active (has tokens inside)
 * @param {string} zoneId - Zone ID
 * @param {Array} tokens - Array of token objects
 * @param {Object} zone - Building entry zone
 * @param {boolean} useGrid - True if token positions are in grid coordinates
 * @param {Object} gridConfig - Grid configuration
 * @returns {boolean} - True if zone should be active
 */
export const shouldZoneBeActive = (zoneId, tokens, zone, useGrid = true, gridConfig = null) => {
    const tokensInZone = getTokensInZone(zoneId, tokens, zone, useGrid, gridConfig);
    return tokensInZone.length > 0;
};
