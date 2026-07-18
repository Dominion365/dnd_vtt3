/**
 * Levels Zone Manager
 * Handles map morphing when friendly tokens cross level lines into morph regions
 * 
 * Key concepts:
 * - Level lines (pink) are drawn in the trigger zone area
 * - When a friendly token (player or isFriendly:true NPC) enters the morph region
 * - The map morphs to show the "roof off" version within that region
 * - When all friendly tokens leave the region, it reverts to the original map
 */

import { isPointInRectZone, isPointInPolygon } from '../utils/wallDrawing/wallDrawingUtils';
import { loadMorphZoneData } from '../utils/jsonWallLoader';
import { normalizePathForRenderer } from '../utils/pathUtils';

class LevelsZoneManager {
    constructor() {
        // Track which zones are currently active (morphed)
        this.activeZones = new Map(); // zoneId -> { zone, tokensInZone: Set, morphedImage: Image }

        // Pre-loaded morph target images
        this.preloadedImages = new Map(); // mapPath -> Image

        // Cached morph zone wall/door/vision data
        this.cachedMorphData = new Map(); // zoneId -> { walls, doors, visionLines }

        // Reference to dispatch function
        this.dispatch = null;

        // Original map path for each zone (to revert to)
        this.originalMapPath = null;

        // Throttle debug logging
        this.lastDebugLogTime = 0;
        this.DEBUG_LOG_INTERVAL = 5000; // Log every 5 seconds
    }

    /**
     * Initialize the manager with dispatch function
     */
    initialize(dispatch) {
        this.dispatch = dispatch;
    }

    /**
     * Set the original (current) map path for reverting
     */
    setOriginalMapPath(mapPath) {
        this.originalMapPath = mapPath;
    }

    /**
     * Pre-load all target maps for building entry zones
     * Called when a map is loaded with building entry zones
     */
    preloadZoneMaps(buildingZones) {
        if (!buildingZones || buildingZones.length === 0) return;

        const uniqueMaps = new Set();
        buildingZones.forEach(zone => {
            if (zone.targetMap) {
                uniqueMaps.add(zone.targetMap);
            }
        });

        uniqueMaps.forEach(mapPath => {
            if (!this.preloadedImages.has(mapPath)) {
                const img = new Image();
                const normalizedMapPath = normalizePathForRenderer(mapPath);

                img.onload = () => {
                    this.preloadedImages.set(mapPath, img);
                    console.log(`[LevelsZoneManager] Pre-loaded morph target: ${mapPath}`);
                };
                img.onerror = () => {
                    console.warn(`[LevelsZoneManager] Failed to load map: ${mapPath}`);
                    const fullUrl = new URL(normalizedMapPath, window.location.origin).href;
                    console.error(`[LevelsZoneManager] Full failed URL: ${fullUrl}`);
                };
                img.src = normalizedMapPath;
            }
        });
    }

    /**
     * Check if a canvas pixel position is inside a morph region (in pixels)
     * Used when morphRegion is stored in canvas pixel coordinates
     */
    isPointInMorphRegionPixels(canvasX, canvasY, morphRegion) {
        if (!morphRegion) return false;

        if (morphRegion.shape === 'rectangle' || !morphRegion.shape) {
            const minX = Math.min(morphRegion.startX, morphRegion.endX);
            const maxX = Math.max(morphRegion.startX, morphRegion.endX);
            const minY = Math.min(morphRegion.startY, morphRegion.endY);
            const maxY = Math.max(morphRegion.startY, morphRegion.endY);
            return canvasX >= minX && canvasX <= maxX && canvasY >= minY && canvasY <= maxY;
        } else if (morphRegion.shape === 'polygon' && morphRegion.points) {
            return isPointInPolygon(canvasX, canvasY, morphRegion.points);
        }

        return false;
    }

    /**
     * Check if a grid position is inside a morph region
     * Morph region coordinates are stored in grid cells
     */
    isGridPosInMorphRegion(gridX, gridY, morphRegion) {
        if (!morphRegion) return false;

        if (morphRegion.shape === 'rectangle' || !morphRegion.shape) {
            const minX = Math.min(morphRegion.startX, morphRegion.endX);
            const maxX = Math.max(morphRegion.startX, morphRegion.endX);
            const minY = Math.min(morphRegion.startY, morphRegion.endY);
            const maxY = Math.max(morphRegion.startY, morphRegion.endY);
            return gridX >= minX && gridX <= maxX && gridY >= minY && gridY <= maxY;
        } else if (morphRegion.shape === 'polygon' && morphRegion.points) {
            // For polygon, points are in grid cells
            return isPointInPolygon(gridX, gridY, morphRegion.points);
        }

        return false;
    }

    /**
     * Check if a grid position is inside a trigger zone (where level lines are drawn)
     * Zone coordinates are stored in grid cells
     */
    isGridPosInTriggerZone(gridX, gridY, zone) {
        if (!zone) return false;

        if (zone.shape === 'rectangle' || !zone.shape) {
            const minX = Math.min(zone.startX, zone.endX);
            const maxX = Math.max(zone.startX, zone.endX);
            const minY = Math.min(zone.startY, zone.endY);
            const maxY = Math.max(zone.startY, zone.endY);
            return gridX >= minX && gridX <= maxX && gridY >= minY && gridY <= maxY;
        } else if (zone.shape === 'polygon' && zone.points) {
            return isPointInPolygon(gridX, gridY, zone.points);
        }

        return false;
    }

    /**
     * Get friendly tokens from characters and enemies arrays
     * Friendly = players (isPlayer: true) OR friendly NPCs (isFriendly: true)
     */
    getFriendlyTokens(characters, enemies) {
        const friendlyTokens = [];

        // Add player characters
        if (characters) {
            characters.forEach(char => {
                if (char.isPlayer !== false) { // Default to true if not specified
                    friendlyTokens.push({
                        id: char.id,
                        gridX: char.gridX,
                        gridY: char.gridY,
                        name: char.name || 'Player',
                        isPlayer: true
                    });
                }
            });
        }

        // Add friendly NPCs
        if (enemies) {
            enemies.forEach(npc => {
                if (npc.isFriendly === true) {
                    friendlyTokens.push({
                        id: npc.id,
                        gridX: npc.gridX,
                        gridY: npc.gridY,
                        name: npc.name || 'NPC',
                        isPlayer: false
                    });
                }
            });
        }

        return friendlyTokens;
    }

    /**
     * Convert grid position to canvas coordinates
     */
    gridToCanvas(gridX, gridY, gridConfig) {
        const gridSize = gridConfig?.gridCellSize || 50;
        const offsetX = gridConfig?.gridOffsetX || 0;
        const offsetY = gridConfig?.gridOffsetY || 0;

        return {
            x: offsetX + gridX * gridSize + gridSize / 2,
            y: offsetY + gridY * gridSize + gridSize / 2
        };
    }

    /**
     * Convert grid position to world/map coordinates (no pan/zoom)
     * NOTE: Zone drawing in useBuildingZoneDrawing.js does NOT use gridOffsetX/Y
     * It converts canvas coords to map coords using only pan/zoom
     */
    gridToWorld(gridX, gridY, gridConfig) {
        const gridSize = gridConfig?.mapGridSize ||
            (gridConfig?.mapPixelWidth && gridConfig?.gridColumns
                ? gridConfig.mapPixelWidth / gridConfig.gridColumns
                : gridConfig?.gridCellSize || 50);
        // Building zones are stored in map/native coordinates, not rendered screen pixels.
        return {
            x: gridX * gridSize + gridSize / 2,
            y: gridY * gridSize + gridSize / 2
        };
    }

    /**
     * Check if a world position is inside a trigger zone
     * Trigger zone is stored in world/map coordinates (same as morphRegion)
     */
    isPointInTriggerZone(worldX, worldY, zoneData) {
        if (!zoneData) return false;

        if (zoneData.shape === 'rectangle' || !zoneData.shape) {
            const minX = Math.min(zoneData.startX, zoneData.endX);
            const maxX = Math.max(zoneData.startX, zoneData.endX);
            const minY = Math.min(zoneData.startY, zoneData.endY);
            const maxY = Math.max(zoneData.startY, zoneData.endY);
            return worldX >= minX && worldX <= maxX && worldY >= minY && worldY <= maxY;
        } else if (zoneData.shape === 'polygon' && zoneData.points) {
            return isPointInPolygon(worldX, worldY, zoneData.points);
        }

        return false;
    }

    /**
     * Update zone states based on current token positions
     * 
     * Logic:
     * 1. Trigger zone (zoneData) = doorway/entry point that TRIGGERS the morph
     * 2. Morph region = the area that STAYS REVEALED while token is inside
     * 3. When token enters trigger zone -> activate morph
     * 4. Morph stays active while token is in morph region
     * 5. Morph deactivates only when token leaves morph region
     */
    updateZones(characters, enemies, buildingZones, gridConfig) {
        if (!buildingZones || buildingZones.length === 0) {
            return { changed: false, changes: [] };
        }

        const friendlyTokens = this.getFriendlyTokens(characters, enemies);
        const now = Date.now();
        const shouldLog = now - this.lastDebugLogTime >= this.DEBUG_LOG_INTERVAL;

        // Throttled debug log for tokens and zones with gridConfig
        if (shouldLog && friendlyTokens.length > 0) {
            console.log(`[LevelsZoneManager] Grid config:`, gridConfig);
            console.log(`[LevelsZoneManager] Checking ${friendlyTokens.length} friendly tokens against ${buildingZones.length} building zones`);
            this.lastDebugLogTime = now;
        }

        const changes = [];
        let changed = false;

        // Check each building zone
        buildingZones.forEach(zone => {
            // Check if zone has required data
            // Trigger zones are stored in zone.triggerZones array
            // Legacy support: Trigger zone data at ROOT level (startX, startY, etc.)
            const triggerZones = zone.triggerZones || [zone];
            const hasTriggerZones = triggerZones.some(tz =>
                tz.startX !== undefined && tz.startY !== undefined &&
                tz.endX !== undefined && tz.endY !== undefined
            );
            const hasMorphRegion = zone.morphRegion !== undefined && zone.morphRegion !== null;

            if (!hasMorphRegion || !hasTriggerZones) {
                if (shouldLog) {
                    console.log(`[LevelsZoneManager] Zone ${zone.name || zone._id} missing data:`, {
                        hasTriggerZones,
                        hasMorphRegion,
                        triggerZonesCount: triggerZones.length,
                        morphRegion: zone.morphRegion
                    });
                }
                return;
            }

            const zoneId = zone._id;
            const previousActive = this.activeZones.has(zoneId);
            const tokensNowInMorphRegion = new Set();
            const tokensInTriggerZone = new Set();

            // Check each friendly token
            friendlyTokens.forEach(token => {
                // Convert token grid position to world/map coordinates
                const tokenWorldPos = this.gridToWorld(token.gridX, token.gridY, gridConfig);

                // Check if token is in any trigger zone (entry point)
                const inTriggerZone = triggerZones.some(tz => this.isPointInTriggerZone(tokenWorldPos.x, tokenWorldPos.y, tz));
                if (inTriggerZone) {
                    tokensInTriggerZone.add(token.id);
                    console.log(`[LevelsZoneManager] 🚪 Token ${token.name} entered a trigger zone of ${zone.name || zone._id}`);
                }

                // Check if token is in morph region (the revealed area)
                const inMorphRegion = this.isPointInMorphRegionPixels(tokenWorldPos.x, tokenWorldPos.y, zone.morphRegion);
                if (inMorphRegion) {
                    tokensNowInMorphRegion.add(token.id);
                }

                // Debug logging (throttled)
                if (shouldLog) {
                    console.log(`[LevelsZoneManager] Token ${token.name} at world (${Math.round(tokenWorldPos.x)}, ${Math.round(tokenWorldPos.y)})`);
                    console.log(`  - Trigger zone: ${inTriggerZone}, Morph region: ${inMorphRegion}`);
                }
            });

            // Determine new active state
            const nowActive = tokensNowInMorphRegion.size > 0 || tokensInTriggerZone.size > 0;
            const combinedTokensInZone = new Set([...tokensNowInMorphRegion, ...tokensInTriggerZone]);

            if (nowActive !== previousActive) {
                changed = true;
                changes.push({
                    zoneId,
                    zoneName: zone.name,
                    nowActive,
                    tokensInZone: Array.from(combinedTokensInZone),
                    tokensInMorphRegion: Array.from(tokensNowInMorphRegion),
                    tokensInTriggerZone: Array.from(tokensInTriggerZone)
                });

                if (nowActive) {
                    // Zone became active - start morph
                    this.activeZones.set(zoneId, {
                        zone,
                        tokensInZone: combinedTokensInZone,
                        activatedAt: Date.now()
                    });
                    console.log(`[LevelsZoneManager] ✅ Zone ${zone.name || zone._id} ACTIVATED`);
                } else {
                    // Zone became inactive - end morph
                    this.activeZones.delete(zoneId);
                    console.log(`[LevelsZoneManager] ❌ Zone ${zone.name || zone._id} DEACTIVATED`);
                }
            } else if (nowActive) {
                // Zone still active, update token set
                const zoneData = this.activeZones.get(zoneId);
                if (zoneData) {
                    zoneData.tokensInZone = combinedTokensInZone;
                }
            }
        });

        return { changed, changes };
    }

    /**
     * Get all currently active zones
     */
    getActiveZones() {
        return Array.from(this.activeZones.entries()).map(([zoneId, data]) => ({
            zoneId,
            ...data
        }));
    }

    /**
     * Check if a specific zone is active
     */
    isZoneActive(zoneId) {
        return this.activeZones.has(zoneId);
    }

    /**
     * Get preloaded image for a map path
     */
    getPreloadedImage(mapPath) {
        return this.preloadedImages.get(mapPath);
    }

    /**
     * Pre-load morph zone wall/door/vision data for all building entry zones
     * Called when a map is loaded with building entry zones
     */
    async preloadZoneData(buildingZones) {
        if (!buildingZones || buildingZones.length === 0) return;

        const loadPromises = buildingZones.map(async zone => {
            if (zone.targetMapData && !this.cachedMorphData.has(zone._id)) {
                const data = await loadMorphZoneData(zone);
                if (data) {
                    this.cachedMorphData.set(zone._id, data);
                    console.log(`[LevelsZoneManager] Cached morph data for zone ${zone.name || zone._id}`);
                }
            }
        });

        await Promise.all(loadPromises);
    }

    /**
     * Activate a zone - load and apply morph wall/door/vision data
     * Called when a zone becomes active (player enters)
     */
    async activateZone(zone) {
        if (!zone || !this.dispatch) return;

        const zoneId = zone._id;

        // Load morph data if not cached
        if (!this.cachedMorphData.has(zoneId) && zone.targetMapData) {
            const data = await loadMorphZoneData(zone);
            if (data) {
                this.cachedMorphData.set(zoneId, data);
            }
        }

        const morphData = this.cachedMorphData.get(zoneId);
        if (morphData && this.dispatch) {
            // Dispatch action to swap wall/door/vision data
            this.dispatch({
                type: 'ACTIVATE_MORPH_ZONE_DATA',
                payload: {
                    zoneId,
                    walls: morphData.walls || [],
                    doors: morphData.doors || [],
                    visionLines: morphData.visionLines || morphData.lights || [],
                    mergeStrategy: 'replace' // Can be 'replace' or 'merge'
                }
            });
            console.log(`[LevelsZoneManager] 🔒 Activated morph zone data for ${zone.name || zoneId}`);
        }
    }

    /**
     * Deactivate a zone - restore original wall/door/vision data
     * Called when a zone becomes inactive (player leaves)
     */
    deactivateZone(zoneId) {
        if (!this.dispatch) return;

        // Dispatch action to restore original data
        this.dispatch({
            type: 'DEACTIVATE_MORPH_ZONE_DATA',
            payload: { zoneId }
        });
        console.log(`[LevelsZoneManager] 🔓 Deactivated morph zone data for zone ${zoneId}`);
    }

    /**
     * Update zone states based on current token positions (enhanced with wall data swapping)
     * 
     * Logic:
     * 1. Trigger zone (zoneData) = doorway/entry point that TRIGGERS the morph
     * 2. Morph region = the area that STAYS REVEALED while token is inside
     * 3. When token enters trigger zone -> activate morph (including wall data swap)
     * 4. Morph stays active while token is in morph region
     * 5. Morph deactivates only when token leaves morph region (restore wall data)
     */
    async updateZonesWithData(characters, enemies, buildingZones, gridConfig) {
        if (!buildingZones || buildingZones.length === 0) {
            return { changed: false, changes: [] };
        }

        const friendlyTokens = this.getFriendlyTokens(characters, enemies);
        const now = Date.now();
        const shouldLog = now - this.lastDebugLogTime >= this.DEBUG_LOG_INTERVAL;

        if (shouldLog && friendlyTokens.length > 0) {
            console.log(`[LevelsZoneManager] Checking ${friendlyTokens.length} friendly tokens against ${buildingZones.length} building zones`);
            this.lastDebugLogTime = now;
        }

        const changes = [];
        let changed = false;

        // Check each building zone
        for (const zone of buildingZones) {
            const triggerZones = zone.triggerZones || [zone];
            const hasTriggerZones = triggerZones.some(tz =>
                tz.startX !== undefined && tz.startY !== undefined &&
                tz.endX !== undefined && tz.endY !== undefined
            );
            const hasMorphRegion = zone.morphRegion !== undefined && zone.morphRegion !== null;

            if (!hasMorphRegion || !hasTriggerZones) continue;

            const zoneId = zone._id;
            const previousActive = this.activeZones.has(zoneId);
            const tokensNowInMorphRegion = new Set();
            const tokensInTriggerZone = new Set();

            // Check each friendly token
            for (const token of friendlyTokens) {
                const tokenWorldPos = this.gridToWorld(token.gridX, token.gridY, gridConfig);

                // Check trigger zones
                const inTriggerZone = triggerZones.some(tz => this.isPointInTriggerZone(tokenWorldPos.x, tokenWorldPos.y, tz));
                if (inTriggerZone) {
                    tokensInTriggerZone.add(token.id);
                }

                // Check morph region
                const inMorphRegion = this.isPointInMorphRegionPixels(tokenWorldPos.x, tokenWorldPos.y, zone.morphRegion);
                if (inMorphRegion) {
                    tokensNowInMorphRegion.add(token.id);
                }
            }

            // Determine new active state
            const nowActive = tokensNowInMorphRegion.size > 0 || tokensInTriggerZone.size > 0;
            const combinedTokensInZone = new Set([...tokensNowInMorphRegion, ...tokensInTriggerZone]);

            if (nowActive !== previousActive) {
                changed = true;
                changes.push({
                    zoneId,
                    zoneName: zone.name,
                    nowActive,
                    tokensInZone: Array.from(combinedTokensInZone),
                    tokensInMorphRegion: Array.from(tokensNowInMorphRegion),
                    tokensInTriggerZone: Array.from(tokensInTriggerZone)
                });

                if (nowActive) {
                    // Zone became active - start morph and swap wall data
                    this.activeZones.set(zoneId, {
                        zone,
                        tokensInZone: combinedTokensInZone,
                        activatedAt: Date.now()
                    });
                    console.log(`[LevelsZoneManager] ✅ Zone ${zone.name || zoneId} ACTIVATED`);

                    // Activate wall/door/vision data swap
                    await this.activateZone(zone);
                } else {
                    // Zone became inactive - end morph and restore wall data
                    this.activeZones.delete(zoneId);
                    console.log(`[LevelsZoneManager] ❌ Zone ${zone.name || zoneId} DEACTIVATED`);

                    // Deactivate wall/door/vision data swap
                    this.deactivateZone(zoneId);
                }
            } else if (nowActive) {
                // Zone still active, update token set
                const zoneData = this.activeZones.get(zoneId);
                if (zoneData) {
                    zoneData.tokensInZone = combinedTokensInZone;
                }
            }
        }

        return { changed, changes };
    }

    /**
     * Clear all active zones (e.g., when loading a new map)
     */
    clearAll() {
        this.activeZones.clear();
        this.cachedMorphData.clear();
    }

    /**
     * Clear cached morph data (e.g., when loading a new map)
     */
    clearCachedData() {
        this.cachedMorphData.clear();
        if (this.dispatch) {
            this.dispatch({ type: 'CLEAR_MORPH_ZONE_CACHE' });
        }
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.activeZones.clear();
        this.preloadedImages.clear();
        this.cachedMorphData.clear();
        this.dispatch = null;
    }
}

// Export singleton instance
export const levelsZoneManager = new LevelsZoneManager();
export default levelsZoneManager;
