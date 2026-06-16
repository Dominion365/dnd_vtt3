/**
 * useLevelsZoneMonitoring Hook
 * Monitors friendly token positions and triggers map morphing for building entry zones
 */

import { useEffect, useRef, useCallback } from 'react';
import { levelsZoneManager } from '../systems/LevelsZoneManager';

/**
 * Hook to monitor token positions and activate morph zones
 * @param {Object} state - Game state
 * @param {Function} dispatch - Dispatch function
 */
export const useLevelsZoneMonitoring = (state, dispatch) => {
    const lastUpdateTime = useRef(0);
    const UPDATE_INTERVAL = 100; // Update every 100ms (10 times per second)
    const isInitialized = useRef(false);

    // Initialize the zone manager
    useEffect(() => {
        if (!isInitialized.current) {
            levelsZoneManager.initialize(dispatch);
            isInitialized.current = true;
        }
    }, [dispatch]);

    // Pre-load zone maps when building zones are loaded
    useEffect(() => {
        const buildingZones = state.mapZones?.buildingEntryZones || [];
        if (buildingZones.length > 0) {
            levelsZoneManager.preloadZoneMaps(buildingZones);
        }
    }, [state.mapZones?.buildingEntryZones]);

    // Set original map path when map changes
    useEffect(() => {
        if (state.mapBackground) {
            levelsZoneManager.setOriginalMapPath(state.mapBackground);
        }
    }, [state.mapBackground]);

    // Monitor token positions
    const updateZones = useCallback(() => {
        const buildingZones = state.mapZones?.buildingEntryZones || [];

        // Skip if no building zones
        if (buildingZones.length === 0) return;

        const characters = state.characters || [];
        const enemies = state.enemies || [];
        const gridConfig = state.gridConfiguration || {
            gridCellSize: state.gridCellSize || 50,
            gridOffsetX: state.gridOffsetX || 0,
            gridOffsetY: state.gridOffsetY || 0
        };
        const mapDataDimensions = state.mapDataDimensions;

        // Update zones and get changes
        const result = levelsZoneManager.updateZones(characters, enemies, buildingZones, gridConfig, mapDataDimensions);

        // If there are changes, dispatch batch update
        if (result.changed) {
            const activeZonesUpdate = {};

            result.changes.forEach(change => {
                activeZonesUpdate[change.zoneId] = {
                    isActive: change.nowActive,
                    tokensInZone: change.tokensInZone
                };
            });

            dispatch({
                type: 'BATCH_UPDATE_ACTIVE_MORPH_ZONES',
                payload: { activeZones: activeZonesUpdate }
            });
        }
    }, [state.characters, state.enemies, state.mapZones?.buildingEntryZones, state.gridConfiguration, state.gridCellSize, state.gridOffsetX, state.gridOffsetY, state.mapDataDimensions, dispatch]);

    // Main monitoring loop
    useEffect(() => {
        const buildingZones = state.mapZones?.buildingEntryZones || [];

        // Don't run if no building zones
        if (buildingZones.length === 0) return;

        const checkInterval = setInterval(() => {
            const now = Date.now();
            if (now - lastUpdateTime.current >= UPDATE_INTERVAL) {
                lastUpdateTime.current = now;
                updateZones();
            }
        }, UPDATE_INTERVAL);

        return () => {
            clearInterval(checkInterval);
        };
    }, [state.mapZones?.buildingEntryZones, updateZones]);

    // Also update immediately when characters or enemies change position
    useEffect(() => {
        // Debounce by checking time
        const now = Date.now();
        if (now - lastUpdateTime.current >= 50) {
            lastUpdateTime.current = now;
            updateZones();
        }
    }, [state.characters?.map(c => `${c.id}:${c.gridX}:${c.gridY}`).join(','),
    state.enemies?.map(e => `${e.id}:${e.gridX}:${e.gridY}`).join(','),
        updateZones]);

    // Clean up on unmount
    useEffect(() => {
        return () => {
            // Don't destroy on unmount, just clear active zones
            // levelsZoneManager.destroy();
        };
    }, []);

    return {
        activeZones: levelsZoneManager.getActiveZones(),
        isZoneActive: levelsZoneManager.isZoneActive.bind(levelsZoneManager),
        getPreloadedImage: levelsZoneManager.getPreloadedImage.bind(levelsZoneManager)
    };
};

export default useLevelsZoneMonitoring;