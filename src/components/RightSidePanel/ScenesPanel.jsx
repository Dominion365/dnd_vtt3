import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext';
import { useTouchFeedback } from '../../hooks/useTouchFeedback';
import networkManager from '../../systems/NetworkManager';
import { parseJsonWallData } from '../../utils/jsonWallLoader';
import { normalizePathForRenderer, isShareablePath, inlineLocalMapAsDataUrl } from '../../utils/pathUtils';
import './ScenesPanel.css';

const ScenesPanel = () => {
    const { state, dispatch } = useGame();
    const savedScenes = state.savedScenes || [];
    const isGamemaster = state.networkState?.role === 'gamemaster' || !state.networkState?.connected;
    const { simulateHapticFeedback } = useTouchFeedback(state.settings);

    const [editingSceneId, setEditingSceneId] = useState(null);
    const [editName, setEditName] = useState('');
    const [contextMenu, setContextMenu] = useState(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const longPressTimer = useRef(null);
    const touchStartPos = useRef({ x: 0, y: 0 });

    // Close context menu on outside click
    useEffect(() => {
        if (!contextMenu) return;

        const handleClickOutside = (e) => {
            if (e.target.closest('.scene-context-menu')) return;
            setContextMenu(null);
        };

        // Delay attaching to ensure any current event bubbling finishes
        const timerId = setTimeout(() => {
            document.addEventListener('pointerdown', handleClickOutside);
            document.addEventListener('contextmenu', handleClickOutside);
        }, 50);

        return () => {
            clearTimeout(timerId);
            document.removeEventListener('pointerdown', handleClickOutside);
            document.removeEventListener('contextmenu', handleClickOutside);
        };
    }, [contextMenu]);

    if (!isGamemaster) {
        return (
            <div className="scenes-tab gm-only-warning">
                <h3>GM Only</h3>
                <p>You must be a Gamemaster to manage scenes.</p>
            </div>
        );
    }

    const handleSaveCurrentScene = () => {
        // Build the scene payload from current state
        const scenePayload = {
            name: `Scene ${savedScenes.length + 1}`,
            mapPath: state.selectedMap,
            mapDataDimensions: state.mapDataDimensions,
            mapWalls: state.mapWalls,
            doors: state.doors,
            gridConfiguration: state.gridConfiguration,
            mapZones: state.mapZones,
            characters: state.characters,
            enemies: state.enemies,
            floorItems: state.floorItems,
            floorItemCaches: state.floorItemCaches || [],
            weatherEffects: state.weatherEffects,
            timeOfDay: state.timeOfDay
        };

        dispatch({
            type: 'SAVE_SCENE',
            payload: scenePayload
        });
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        // Ignore internal drops (e.g., from the Compendium)
        if (e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('application/json')) {
            return;
        }

        if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;

        const files = Array.from(e.dataTransfer.files);
        let mapFile = null;
        let jsonFile = null;

        files.forEach(f => {
            if (f.type.startsWith('image/') || f.type.startsWith('video/')) {
                mapFile = f;
            } else if (f.name.endsWith('.json')) {
                jsonFile = f;
            }
        });

        if (mapFile || jsonFile) {
            let finalMapPath = state.selectedMap;
            let finalMapDimensions = state.mapDataDimensions;
            let finalWalls = state.mapWalls || [];
            let finalDoors = state.doors || [];
            let sceneName = `Scene ${savedScenes.length + 1}`;

            if (mapFile) {
                sceneName = mapFile.name.replace(/\.[^/.]+$/, "");
                // Use normalizePathForRenderer for local filesystem files
                finalMapPath = normalizePathForRenderer(mapFile.path);
            }

            if (jsonFile) {
                try {
                    const text = await jsonFile.text();
                    const rawData = JSON.parse(text);
                    const parsed = parseJsonWallData(rawData);
                    if (parsed) {
                        finalWalls = parsed.walls || [];
                        finalDoors = parsed.doors || [];
                        if (parsed.dimensions) {
                            finalMapDimensions = parsed.dimensions;
                        }
                    }
                    if (!mapFile) {
                        sceneName = jsonFile.name.replace(/\.[^/.]+$/, "");
                    }
                } catch (err) {
                    console.error("Error parsing dropped JSON walls:", err);
                }
            }

            const scenePayload = {
                name: sceneName,
                mapPath: finalMapPath,
                mapDataDimensions: finalMapDimensions,
                mapWalls: finalWalls,
                doors: finalDoors,
                gridConfiguration: state.gridConfiguration,
                mapZones: state.mapZones || [],
                characters: state.characters || [],
                enemies: state.enemies || [],
                floorItems: state.floorItems || [],
                floorItemCaches: state.floorItemCaches || [],
                weatherEffects: state.weatherEffects,
                timeOfDay: state.timeOfDay
            };

            dispatch({
                type: 'SAVE_SCENE',
                payload: scenePayload
            });
        }
    };

    const handleViewScene = (scene) => {
        dispatch({
            type: 'LOAD_SCENE',
            payload: scene
        });
        setContextMenu(null);
    };

    const handleActivateScene = async (scene) => {
        if (!window.confirm(`Activate "${scene.name}" for all players?`)) {
            setContextMenu(null);
            return;
        }
        setContextMenu(null);

        // Load locally immediately — GM keeps the fast local:// URL.
        dispatch({ type: 'LOAD_SCENE', payload: scene });

        // If the scene's map is local-only (local:// or /local-source/),
        // inline it as a data URL so remote players can actually see it.
        let broadcastScene = scene;
        if (!isShareablePath(scene.mapPath)) {
            // Only offer WebP conversion for image maps. Skip videos (.webm, .mp4
            // etc.) and paths that are already WebP.
            const lowerPath = (scene.mapPath || '').toLowerCase();
            const isImageMap = /\.(jpg|jpeg|png|gif|bmp)(?:\?.*)?$/.test(lowerPath);
            const convertImagesToWebp = isImageMap
                && window.confirm('Convert this map to WebP before sending to players? (Smaller payload, slight quality loss)');

            try {
                const dataUrl = await inlineLocalMapAsDataUrl(scene.mapPath, {
                    convertImagesToWebp,
                    webpQuality: 0.85
                });
                if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
                    const sizeMB = dataUrl.length / (1024 * 1024);
                    if (sizeMB > 20 && !window.confirm(
                        `This map is ~${sizeMB.toFixed(1)}MB when inlined for players. Send anyway?`
                    )) {
                        return;
                    }
                    broadcastScene = { ...scene, mapPath: dataUrl };
                }
            } catch (err) {
                console.error('[ScenesPanel] Failed to inline local map:', err);
                window.alert(
                    'Could not inline this map for players. They will not see the map until you move it into public/assets/.'
                );
                // Still broadcast so non-map state (walls, tokens) propagates.
            }
        }
        networkManager.activateScene(broadcastScene);
    };

    const handleDeleteScene = (sceneId) => {
        if (window.confirm('Are you sure you want to delete this scene?')) {
            dispatch({
                type: 'DELETE_SCENE',
                payload: { sceneId }
            });
        }
        setContextMenu(null);
    };

    const handleStartEdit = (scene) => {
        setEditingSceneId(scene.id);
        setEditName(scene.name);
        setContextMenu(null);
    };

    const openContextMenu = (e, scene) => {
        if (e && typeof e.preventDefault === 'function') {
            try { e.preventDefault(); } catch (err) { }
        }
        if (e && typeof e.stopPropagation === 'function') {
            try { e.stopPropagation(); } catch (err) { }
        }

        try {
            if (simulateHapticFeedback) simulateHapticFeedback(0.7, 'long-press');
        } catch (err) {
            console.error('Haptic error:', err);
        }

        let clientX = window.innerWidth / 2;
        let clientY = window.innerHeight / 2;

        if (e) {
            if (e.clientX !== undefined) clientX = e.clientX;
            else if (e.touches && e.touches.length > 0) clientX = e.touches[0].clientX;
            else if (e.changedTouches && e.changedTouches.length > 0) clientX = e.changedTouches[0].clientX;
        }

        setContextMenu({
            scene,
            x: clientX,
            y: clientY
        });
    };

    const handlePointerDown = (e, scene) => {
        // Only react to primary pointer (left click or single touch)
        if (e.button !== 0 && e.pointerType === 'mouse') return;

        const pointerX = e.clientX || (e.touches && e.touches[0].clientX);
        const pointerY = e.clientY || (e.touches && e.touches[0].clientY);

        touchStartPos.current = { x: pointerX, y: pointerY };

        longPressTimer.current = setTimeout(() => {
            openContextMenu({ clientX: pointerX, clientY: pointerY }, scene);
        }, 500); // 500ms long press
    };

    const handlePointerMove = (e) => {
        if (!longPressTimer.current) return;

        const pointerX = e.clientX || (e.touches && e.touches[0].clientX);
        const pointerY = e.clientY || (e.touches && e.touches[0].clientY);

        if (!pointerX || !pointerY) return;

        const dx = Math.abs(pointerX - touchStartPos.current.x);
        const dy = Math.abs(pointerY - touchStartPos.current.y);

        // Cancel long press if moved more than 10 pixels
        if (dx > 10 || dy > 10) {
            clearTimeout(longPressTimer.current);
            longPressTimer.current = null;
        }
    };

    const handlePointerUpOrCancel = () => {
        if (longPressTimer.current) {
            clearTimeout(longPressTimer.current);
            longPressTimer.current = null;
        }
    };

    const handleSaveEdit = (e, sceneId) => {
        e.stopPropagation();
        dispatch({
            type: 'UPDATE_SCENE',
            payload: {
                sceneId,
                updates: { name: editName }
            }
        });
        setEditingSceneId(null);
    };

    const handleCancelEdit = (e) => {
        e.stopPropagation();
        setEditingSceneId(null);
    };

    // Format timestamp nicely
    const formatTime = (ts) => {
        if (!ts) return '';
        const date = new Date(ts);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div
            className={`scenes-tab ${isDragOver ? 'drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={isDragOver ? { border: '2px dashed #4a90e2', backgroundColor: 'rgba(74, 144, 226, 0.1)' } : {}}
        >
            <div className="scenes-header">
                <h3>Scene Manager</h3>
                <button
                    className="save-scene-btn"
                    onClick={handleSaveCurrentScene}
                >
                    Save Current Board
                </button>
            </div>

            <div className="scenes-list">
                {savedScenes.length === 0 ? (
                    <div className="no-scenes-msg">
                        <p>No scenes saved yet.</p>
                        <p>Configure your map, walls, and tokens, then click "Save Current Board" to create a scene.</p>
                    </div>
                ) : (
                    savedScenes.map(scene => (
                        <div
                            key={scene.id}
                            className="scene-item"
                            onContextMenu={(e) => openContextMenu(e, scene)}
                            onPointerDown={(e) => handlePointerDown(e, scene)}
                            onPointerUp={handlePointerUpOrCancel}
                            onPointerLeave={handlePointerUpOrCancel}
                            onPointerCancel={handlePointerUpOrCancel}
                            onPointerMove={handlePointerMove}
                            style={{ userSelect: 'none' }}
                        >
                            {editingSceneId === scene.id ? (
                                <div className="scene-edit-form" onClick={(e) => e.stopPropagation()}>
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleSaveEdit(e, scene.id);
                                            if (e.key === 'Escape') handleCancelEdit(e);
                                        }}
                                    />
                                    <div className="scene-edit-actions">
                                        <button className="confirm-btn" onClick={(e) => handleSaveEdit(e, scene.id)}>✓</button>
                                        <button className="cancel-btn" onClick={handleCancelEdit}>✗</button>
                                    </div>
                                </div>
                            ) : (
                                <div className="scene-info-wrapper" style={{ width: '100%' }}>
                                    <div className="scene-info">
                                        <h4>{scene.name}</h4>
                                        <span className="scene-meta">
                                            {scene.mapPath} • {formatTime(scene.timestamp)}
                                        </span>
                                    </div>
                                    <div className="scene-mobile-hint">
                                        Long-press or right-click for options
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {contextMenu && createPortal(
                <div
                    className="scene-context-menu"
                    style={{
                        top: Math.min(contextMenu.y, window.innerHeight - 200),
                        left: Math.min(contextMenu.x, window.innerWidth - 200)
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
                >
                    <div className="context-menu-header">{contextMenu.scene.name}</div>
                    <button onClick={() => handleViewScene(contextMenu.scene)}>
                        👁️ View (Local Only)
                    </button>
                    <button onClick={() => handleActivateScene(contextMenu.scene)} className="activate-option">
                        🚀 Activate for All Players
                    </button>
                    <div className="context-menu-divider" />
                    <button onClick={() => handleStartEdit(contextMenu.scene)}>
                        ✏️ Edit Name
                    </button>
                    <button onClick={() => handleDeleteScene(contextMenu.scene.id)} className="delete-option">
                        🗑️ Delete Scene
                    </button>
                </div>,
                document.body
            )}
        </div>
    );
};

export default ScenesPanel;
