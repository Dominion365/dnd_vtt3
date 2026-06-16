/**
 * Custom hook for handling building entry zone drawing on the game board
 */
import { useCallback, useEffect, useState } from 'react';
import { canvasToMapCoords } from '../../utils/wallDrawing/wallDrawingUtils';

export const useBuildingZoneDrawing = ({ state, dispatch, canvasRef }) => {
    const { levelsPanel } = state;
    const [dragState, setDragState] = useState({
        isDragging: false,
        index: -1,
        lastMapX: 0,
        lastMapY: 0,
        didMove: false,
        initialState: null
    });

    const handleZoneDrawing = useCallback((e) => {
        if (!levelsPanel?.active || !levelsPanel?.drawMode) return false;

        const canvas = canvasRef.current;
        if (!canvas) return false;

        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        // Get mouse position relative to canvas
        const clientX = e.clientX || e.touches?.[0]?.clientX;
        const clientY = e.clientY || e.touches?.[0]?.clientY;

        if (clientX === undefined || clientY === undefined) return false;

        const canvasX = (clientX - rect.left) * scaleX;
        const canvasY = (clientY - rect.top) * scaleY;

        // Transform canvas coordinates to world coordinates
        // Account for zoom and pan
        const { zoomScale, panOffsetX, panOffsetY } = state;
        const worldX = (canvasX - panOffsetX) / zoomScale;
        const worldY = (canvasY - panOffsetY) / zoomScale;

        // Convert world coordinates to map-data coordinates (resolution-independent)
        const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
        const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
        const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

        const mapCoords = canvasToMapCoords(
            worldX, worldY,
            state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY,
            state.gridConfiguration
        );

        return { mapX: mapCoords.x, mapY: mapCoords.y, handled: true };
    }, [levelsPanel, state, canvasRef]);

    const isPointInZone = (x, y, zone) => {
        if (!zone) return false;
        const minX = Math.min(zone.startX, zone.endX);
        const maxX = Math.max(zone.startX, zone.endX);
        const minY = Math.min(zone.startY, zone.endY);
        const maxY = Math.max(zone.startY, zone.endY);
        return x >= minX && x <= maxX && y >= minY && y <= maxY;
    };

    const handleMouseDown = useCallback((e) => {
        const result = handleZoneDrawing(e);
        if (!result || !result.handled) return false;

        const { mapX, mapY } = result;

        // If in a draw mode, start drawing
        if (levelsPanel.drawMode === 'zone') {
            dispatch({
                type: 'START_DRAWING_BUILDING_ZONE',
                payload: { x: mapX, y: mapY }
            });
            return true;
        } else if (levelsPanel.drawMode === 'morphRegion') {
            dispatch({
                type: 'START_DRAWING_MORPH_REGION',
                payload: { x: mapX, y: mapY }
            });
            return true;
        }

        // Capture state for undo history
        const captureState = () => ({
            pendingZones: [...(levelsPanel.pendingZones || [])].map(z => ({ ...z })),
            pendingMorphRegion: levelsPanel.pendingMorphRegion ? { ...levelsPanel.pendingMorphRegion } : null,
            selectedPendingZoneIndex: levelsPanel.selectedPendingZoneIndex
        });

        // If not drawing, check for dragging/selection of existing pending zones
        const pendingZones = levelsPanel.pendingZones || [];
        for (let i = pendingZones.length - 1; i >= 0; i--) {
            if (isPointInZone(mapX, mapY, pendingZones[i])) {
                dispatch({ type: 'SELECT_PENDING_LEVELS_ZONE', payload: i });
                setDragState({
                    isDragging: true,
                    index: i,
                    lastMapX: mapX,
                    lastMapY: mapY,
                    didMove: false,
                    initialState: captureState()
                });
                return true;
            }
        }

        // Check for morph region selection/drag
        if (levelsPanel.pendingMorphRegion && isPointInZone(mapX, mapY, levelsPanel.pendingMorphRegion)) {
            dispatch({ type: 'SELECT_PENDING_LEVELS_ZONE', payload: -2 });
            setDragState({
                isDragging: true,
                index: -2,
                lastMapX: mapX,
                lastMapY: mapY,
                didMove: false,
                initialState: captureState()
            });
            return true;
        }

        // Clear selection if clicked empty space
        if (levelsPanel.selectedPendingZoneIndex !== -1) {
            dispatch({ type: 'SELECT_PENDING_LEVELS_ZONE', payload: -1 });
        }

        return false;
    }, [handleZoneDrawing, levelsPanel, dispatch, isPointInZone]);

    const handleMouseMove = useCallback((e) => {
        const result = handleZoneDrawing(e);
        if (!result || !result.handled) return false;

        const { mapX, mapY } = result;

        // Handle dragging
        if (dragState.isDragging) {
            const dx = mapX - dragState.lastMapX;
            const dy = mapY - dragState.lastMapY;

            if (dx !== 0 || dy !== 0) {
                dispatch({
                    type: 'MOVE_PENDING_LEVELS_ZONE',
                    payload: { index: dragState.index, dx, dy }
                });
                setDragState(prev => ({
                    ...prev,
                    lastMapX: mapX,
                    lastMapY: mapY,
                    didMove: true
                }));
            }
            return true;
        }

        if (levelsPanel.currentZone && levelsPanel.drawMode === 'zone') {
            dispatch({
                type: 'UPDATE_BUILDING_ZONE_PREVIEW',
                payload: { x: mapX, y: mapY }
            });
            return true;
        } else if (levelsPanel.currentMorphRegion && levelsPanel.drawMode === 'morphRegion') {
            dispatch({
                type: 'UPDATE_MORPH_REGION_PREVIEW',
                payload: { x: mapX, y: mapY }
            });
            return true;
        }

        return false;
    }, [handleZoneDrawing, levelsPanel, dispatch, dragState]);

    const handleMouseUp = useCallback((e) => {
        if (dragState.isDragging) {
            if (dragState.didMove && dragState.initialState) {
                dispatch({
                    type: 'RECORD_LEVELS_MOVE_HISTORY',
                    payload: { prevState: dragState.initialState }
                });
            }
            setDragState({
                isDragging: false,
                index: -1,
                lastMapX: 0,
                lastMapY: 0,
                didMove: false,
                initialState: null
            });
            return true;
        }

        if (!levelsPanel?.active || !levelsPanel?.drawMode) return false;

        // Finalize the drawing when mouse is released
        if (levelsPanel.drawMode === 'zone' && levelsPanel.currentZone) {
            dispatch({ type: 'FINALIZE_BUILDING_ZONE_PREVIEW' });
            return true;
        } else if (levelsPanel.drawMode === 'morphRegion' && levelsPanel.currentMorphRegion) {
            dispatch({ type: 'FINALIZE_MORPH_REGION_PREVIEW' });
            return true;
        }

        return false;
    }, [levelsPanel, dispatch, dragState]);

    return {
        handleMouseDown,
        handleMouseMove,
        handleMouseUp
    };
};

