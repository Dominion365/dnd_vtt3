import React, { useState, useEffect, useCallback, useRef } from 'react';
import Draggable from 'react-draggable';
import { useGame } from '../../context/GameContext';
import './LevelsPanel.css';
import ServerFilePicker from './ServerFilePicker';

const LevelsPanel = () => {
    const {
        state,
        dispatch
    } = useGame();

    const { levelsPanel, mapZones } = state;
    const [configModalOpen, setConfigModalOpen] = useState(false);
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [pickingFor, setPickingFor] = useState('targetMap'); // 'targetMap' or 'targetMapData'
    const [tempZoneConfig, setTempZoneConfig] = useState({
        name: '',
        targetMap: '',
        targetMapData: '', // JSON file for wall/door/vision data
        triggerZones: [],
        morphRegion: null
    });

    const panelRef = useRef(null);
    const modalRef = useRef(null);

    // Handle keyboard shortcuts
    const handleKeyDown = useCallback((e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }

        // Escape: Cancel drawing or close panel
        if (e.key === 'Escape') {
            e.preventDefault();
            if (levelsPanel.drawMode || levelsPanel.currentZone || levelsPanel.currentMorphRegion) {
                dispatch({ type: 'CANCEL_BUILDING_ZONE_DRAWING' });
            } else {
                dispatch({ type: 'TOGGLE_LEVELS_PANEL' });
            }
            return;
        }
    }, [levelsPanel, dispatch]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleKeyDown]);

    const handleSetDrawMode = (mode) => {
        dispatch({ type: 'SET_LEVELS_DRAW_MODE', payload: mode });
    };

    const handleSetShapeMode = (shape) => {
        dispatch({ type: 'SET_LEVELS_SHAPE_MODE', payload: shape });
    };

    const handleOpenConfigModal = () => {
        // Prepare temporary configuration
        // Use pendingZones/pendingMorphRegion if available (after drawing complete), otherwise use current
        setTempZoneConfig({
            name: '',
            targetMap: '',
            targetMapData: '', // JSON file for wall/door/vision data
            triggerZones: levelsPanel.pendingZones?.length > 0 ? levelsPanel.pendingZones : (levelsPanel.currentZone ? [levelsPanel.currentZone] : []),
            morphRegion: levelsPanel.pendingMorphRegion || levelsPanel.currentMorphRegion
        });
        setConfigModalOpen(true);
    };

    const handleSaveZone = () => {
        if (!tempZoneConfig.triggerZones?.length || !tempZoneConfig.morphRegion || !tempZoneConfig.targetMap) {
            alert('Please draw both at least one trigger zone and a morph region, and specify the target map.');
            return;
        }

        dispatch({
            type: 'FINALIZE_BUILDING_ENTRY_ZONE',
            payload: {
                triggerZones: tempZoneConfig.triggerZones,
                morphRegion: tempZoneConfig.morphRegion,
                targetMap: tempZoneConfig.targetMap,
                targetMapData: tempZoneConfig.targetMapData || '', // JSON file for wall/door/vision data
                name: tempZoneConfig.name || `Building ${Date.now()}`,
                metadata: {}
            }
        });

        setConfigModalOpen(false);
        setTempZoneConfig({
            name: '',
            targetMap: '',
            targetMapData: '',
            triggerZones: [],
            morphRegion: null
        });
    };

    const handleDeleteZone = (zoneId) => {
        if (window.confirm('Delete this building entry zone?')) {
            dispatch({ type: 'DELETE_BUILDING_ENTRY_ZONE', payload: { zoneId } });
        }
    };

    const handleSelectZone = (zoneId) => {
        dispatch({ type: 'SELECT_BUILDING_ENTRY_ZONE', payload: { zoneId } });
    };

    const buildingZones = mapZones?.buildingEntryZones || [];

    return (
        <Draggable nodeRef={panelRef} handle=".panel-header">
            <div
                className="levels-panel"
                ref={panelRef}
            >
                <div className="panel-header">
                    <h3>🏛️ Levels Panel</h3>
                    <button
                        className="close-button"
                        onClick={() => dispatch({ type: 'TOGGLE_LEVELS_PANEL' })}
                    >
                        ×
                    </button>
                </div>

                <div className="panel-content">
                    {/* Shape Mode Selection */}
                    <div className="panel-section">
                        <label>Shape Mode:</label>
                        <div className="button-group">
                            <button
                                className={`tool-button ${levelsPanel.shapeMode === 'rectangle' ? 'active' : ''}`}
                                onClick={() => handleSetShapeMode('rectangle')}
                            >
                                Rectangle
                            </button>
                            <button
                                className={`tool-button ${levelsPanel.shapeMode === 'polygon' ? 'active' : ''}`}
                                onClick={() => handleSetShapeMode('polygon')}
                                title="Click to add points, double-click to close polygon"
                            >
                                Polygon
                            </button>
                        </div>
                    </div>

                    {/* Drawing Controls */}
                    <div className="panel-section">
                        <label>Draw Tools:</label>
                        <div className="button-group">
                            <button
                                className={`action-button ${levelsPanel.drawMode === 'zone' ? 'active' : ''}`}
                                onClick={() => handleSetDrawMode(levelsPanel.drawMode === 'zone' ? null : 'zone')}
                                title="Draw the trigger zone (where player enters)"
                            >
                                {levelsPanel.drawMode === 'zone' ? '✓ Drawing Trigger Zone' : '📍 Draw Trigger Zone'}
                            </button>
                            <button
                                className={`action-button ${levelsPanel.drawMode === 'morphRegion' ? 'active' : ''}`}
                                onClick={() => handleSetDrawMode(levelsPanel.drawMode === 'morphRegion' ? null : 'morphRegion')}
                                title="Draw the morph region (area to show roof-off)"
                            >
                                {levelsPanel.drawMode === 'morphRegion' ? '✓ Drawing Region' : '🎨 Draw Morph Region'}
                            </button>
                        </div>
                        <div className="help-text-small">
                            {!levelsPanel.drawMode && '1. Draw trigger zone (doorway)'}
                            {levelsPanel.drawMode === 'zone' && levelsPanel.shapeMode === 'rectangle' && '💡 Click and drag to draw draw trigger zone'}
                            {levelsPanel.drawMode === 'zone' && levelsPanel.shapeMode === 'polygon' && '💡 Click to add points, double-click to finish'}
                            {levelsPanel.drawMode === 'morphRegion' && levelsPanel.shapeMode === 'rectangle' && '💡 Click and drag to draw morph region'}
                            {levelsPanel.drawMode === 'morphRegion' && levelsPanel.shapeMode === 'polygon' && '💡 Click to add points, double-click to finish'}
                        </div>
                    </div>

                    {/* Configuration & Save */}
                    {(levelsPanel.currentZone || levelsPanel.currentMorphRegion || levelsPanel.pendingZones?.length > 0 || levelsPanel.pendingMorphRegion) && (
                        <div className="panel-section highlight-section">
                            <label>Current Drawing:</label>
                            <div className="status-grid">
                                <div className={`status-item ${(levelsPanel.pendingZones?.length > 0 || levelsPanel.currentZone) ? 'complete' : 'pending'}`}>
                                    <span className="status-label">Trigger Zones:</span>
                                    <span className="status-value">
                                        {levelsPanel.pendingZones?.length || (levelsPanel.currentZone ? 1 : 0)}
                                    </span>
                                </div>
                                <div className={`status-item ${(levelsPanel.pendingMorphRegion || levelsPanel.currentMorphRegion) ? 'complete' : 'pending'}`}>
                                    <span className="status-label">Morph Region:</span>
                                    <span className="status-value">{(levelsPanel.pendingMorphRegion || levelsPanel.currentMorphRegion) ? '✓' : '✗'}</span>
                                </div>
                            </div>

                            {/* Pending Items List */}
                            {(levelsPanel.pendingZones?.length > 0 || levelsPanel.pendingMorphRegion) && (
                                <div className="pending-items-list" style={{ marginTop: '10px', maxHeight: '150px', overflowY: 'auto' }}>
                                    <label style={{ fontSize: '11px', color: '#888' }}>Pending Elements (Click to Select):</label>
                                    {levelsPanel.pendingZones?.map((zone, idx) => (
                                        <div
                                            key={`pending-zone-${idx}`}
                                            className={`pending-item ${levelsPanel.selectedPendingZoneIndex === idx ? 'selected' : ''}`}
                                            onClick={() => dispatch({ type: 'SELECT_PENDING_LEVELS_ZONE', payload: idx })}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '4px 8px',
                                                background: levelsPanel.selectedPendingZoneIndex === idx ? 'rgba(0, 255, 0, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                                                border: levelsPanel.selectedPendingZoneIndex === idx ? '1px solid #00FF00' : '1px solid #444',
                                                borderRadius: '4px',
                                                marginBottom: '4px',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            <span>📍 Trigger Zone {idx + 1}</span>
                                            <button
                                                className="delete-small"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    dispatch({ type: 'DELETE_PENDING_LEVELS_ZONE', payload: idx });
                                                }}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px' }}
                                                title="Remove this zone"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    ))}
                                    {levelsPanel.pendingMorphRegion && (
                                        <div
                                            className={`pending-item ${levelsPanel.selectedPendingZoneIndex === -2 ? 'selected' : ''}`}
                                            onClick={() => dispatch({ type: 'SELECT_PENDING_LEVELS_ZONE', payload: -2 })}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '4px 8px',
                                                background: levelsPanel.selectedPendingZoneIndex === -2 ? 'rgba(0, 255, 0, 0.15)' : 'rgba(255, 105, 180, 0.1)',
                                                border: levelsPanel.selectedPendingZoneIndex === -2 ? '1px solid #00FF00' : '1px solid #444',
                                                borderRadius: '4px',
                                                marginBottom: '4px',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            <span>🎨 Morph Region</span>
                                            <button
                                                className="delete-small"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    dispatch({ type: 'DELETE_PENDING_LEVELS_ZONE', payload: -2 });
                                                }}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px' }}
                                                title="Remove morph region"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className="button-group" style={{ marginTop: '8px' }}>
                                <button
                                    className="action-button primary"
                                    onClick={handleOpenConfigModal}
                                    disabled={!(levelsPanel.pendingZones?.length > 0 || levelsPanel.currentZone) || !(levelsPanel.pendingMorphRegion || levelsPanel.currentMorphRegion)}
                                    title="Configure and save building entry zone"
                                >
                                    ⚙️ Configure & Save
                                </button>
                                <button
                                    className="action-button"
                                    onClick={() => dispatch({ type: 'CANCEL_BUILDING_ZONE_DRAWING' })}
                                >
                                    ✕ Cancel
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Building Zone List */}
                    <div className="panel-section">
                        <label>Building Entry Zones ({buildingZones.length}):</label>
                        {buildingZones.length === 0 ? (
                            <div className="help-text-small">
                                No building entry zones. Create one above!
                            </div>
                        ) : (
                            <div className="zone-list">
                                {buildingZones.map(zone => (
                                    <div
                                        key={zone._id}
                                        className={`zone-item ${levelsPanel.selectedZoneId === zone._id ? 'selected' : ''}`}
                                        onClick={() => handleSelectZone(zone._id)}
                                    >
                                        <div className="zone-item-header">
                                            <span className="zone-name">🏛️ {zone.name}</span>
                                        </div>
                                        <div className="zone-item-details">
                                            <small>Target: {zone.targetMap || 'Not set'}</small>
                                        </div>
                                        <div className="zone-item-actions">
                                            <button
                                                className="zone-action-btn delete"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteZone(zone._id);
                                                }}
                                                title="Delete zone"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Clear All */}
                    {buildingZones.length > 0 && (
                        <div className="panel-section">
                            <button
                                className="action-button danger"
                                onClick={() => {
                                    if (window.confirm('Clear all building entry zones?')) {
                                        dispatch({ type: 'CLEAR_ZONES_BY_TYPE', payload: 'buildingEntry' });
                                    }
                                }}
                            >
                                🗑️ Clear All Zones
                            </button>
                        </div>
                    )}

                    {/* Help Text */}
                    <div className="help-text">
                        <strong>Instructions:</strong><br />
                        1. Draw trigger zone (doorway)<br />
                        2. Draw morph region (building interior)<br />
                        3. Configure target map path<br />
                        4. Save zone
                    </div>
                </div>

                {/* Configuration Modal */}
                {configModalOpen && (
                    <div className="modal-overlay" onClick={() => setConfigModalOpen(false)}>
                        <Draggable nodeRef={modalRef} handle=".modal-header">
                            <div className="modal-content" ref={modalRef} onClick={(e) => e.stopPropagation()}>
                                <div className="modal-header">
                                    <h4>Configure Building Entry Zone</h4>
                                    <button className="close-button" onClick={() => setConfigModalOpen(false)}>×</button>
                                </div>
                                <div className="modal-body">
                                    <div className="form-group">
                                        <label>Zone Name:</label>
                                        <input
                                            type="text"
                                            value={tempZoneConfig.name}
                                            onChange={(e) => setTempZoneConfig({ ...tempZoneConfig, name: e.target.value })}
                                            placeholder="e.g., Tavern Entrance"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Target Map (Roof-Off):</label>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <input
                                                type="text"
                                                value={tempZoneConfig.targetMap}
                                                onChange={(e) => setTempZoneConfig({ ...tempZoneConfig, targetMap: e.target.value })}
                                                placeholder="/assets/campaign/demo_village/village/map.webp"
                                                style={{ flex: 1 }}
                                            />
                                            <button
                                                className="action-button"
                                                onClick={async () => {
                                                    const isElectronUA = navigator.userAgent.includes('Electron');
                                                    console.log('[LevelsPanel] Browse clicked. electronAPI available:', !!window.electronAPI, 'Electron UA:', isElectronUA);

                                                    // Provide extra info if we think we are in Electron but have no API
                                                    if (isElectronUA && !window.electronAPI) {
                                                        console.error('[LevelsPanel] ERROR: Running in Electron but window.electronAPI is missing! Check if preload.js is loading.');
                                                    }

                                                    // Use Electron's native dialog if available
                                                    if (window.electronAPI?.showOpenDialog) {
                                                        try {
                                                            const relativePath = await window.electronAPI.showOpenDialog({
                                                                filters: [
                                                                    { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] },
                                                                    { name: 'All Files', extensions: ['*'] }
                                                                ]
                                                            });
                                                            if (relativePath) {
                                                                console.log('[LevelsPanel] Electron dialog returned path:', relativePath);
                                                                setTempZoneConfig({ ...tempZoneConfig, targetMap: relativePath });
                                                            }
                                                        } catch (err) {
                                                            console.error('[LevelsPanel] Electron dialog failed:', err);
                                                        }
                                                    } else {
                                                        // Open our custom Server File Picker for browser mode
                                                        console.log('[LevelsPanel] Opening Server File Picker for targetMap');
                                                        setPickingFor('targetMap');
                                                        setIsPickerOpen(true);
                                                    }
                                                }}
                                                title="Browse for map file"
                                            >
                                                📁 Browse
                                            </button>
                                        </div>
                                        <small>Path to the roof-off version of the map (or select from quick picks below)</small>
                                    </div>
                                    <div className="form-group">
                                        <label>Quick Picks (Demo Village):</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            <button
                                                className="action-button"
                                                style={{ fontSize: '11px', padding: '4px 8px' }}
                                                onClick={() => setTempZoneConfig({ ...tempZoneConfig, targetMap: '/assets/campaign/demo_village/village/city1-fortress_roofless.webp' })}
                                            >
                                                🏰 Fortress (roofless)
                                            </button>
                                            <button
                                                className="action-button"
                                                style={{ fontSize: '11px', padding: '4px 8px' }}
                                                onClick={() => setTempZoneConfig({ ...tempZoneConfig, targetMap: '/assets/campaign/demo_village/village/city1-fortress.webp' })}
                                            >
                                                🏰 Fortress (with roof)
                                            </button>
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label>Or use current map as target:</label>
                                        <button
                                            className="action-button"
                                            style={{ width: '100%' }}
                                            onClick={() => {
                                                // Use current map path
                                                const currentMap = state.mapBackground || state.currentMapPath || '';
                                                setTempZoneConfig({ ...tempZoneConfig, targetMap: currentMap });
                                            }}
                                        >
                                            🗺️ Use Current Map
                                        </button>
                                    </div>

                                    {/* Wall/Door/Vision Data JSON */}
                                    <div className="form-group" style={{ marginTop: '16px', borderTop: '1px solid #444', paddingTop: '12px' }}>
                                        <label>Target Map Data JSON (Optional):</label>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <input
                                                type="text"
                                                value={tempZoneConfig.targetMapData}
                                                onChange={(e) => setTempZoneConfig({ ...tempZoneConfig, targetMapData: e.target.value })}
                                                placeholder="/assets/maps/WEBM/JSON/map_walls.json"
                                                style={{ flex: 1 }}
                                            />
                                            <button
                                                className="action-button"
                                                onClick={async () => {
                                                    // Use Electron's native dialog if available
                                                    if (window.electronAPI?.showOpenDialog) {
                                                        const relativePath = await window.electronAPI.showOpenDialog({
                                                            filters: [
                                                                { name: 'JSON Files', extensions: ['json'] },
                                                                { name: 'All Files', extensions: ['*'] }
                                                            ]
                                                        });
                                                        if (relativePath) {
                                                            console.log('[LevelsPanel] Dialog returned JSON path:', relativePath);
                                                            setTempZoneConfig({ ...tempZoneConfig, targetMapData: relativePath });
                                                        }
                                                    } else {
                                                        // Open our custom Server File Picker for browser mode
                                                        console.log('[LevelsPanel] Opening Server File Picker for targetMapData');
                                                        setPickingFor('targetMapData');
                                                        setIsPickerOpen(true);
                                                    }
                                                }}
                                                title="Browse for JSON wall data file"
                                            >
                                                📄 Browse
                                            </button>
                                        </div>
                                        <small style={{ color: '#888' }}>
                                            JSON file containing walls, doors, and vision data for the roofless map.
                                            When players enter, wall/vision data will swap to this file.
                                        </small>
                                    </div>

                                    {/* Quick auto-generate path */}
                                    <div className="form-group">
                                        <label>Auto-generate data path:</label>
                                        <button
                                            className="action-button"
                                            style={{ width: '100%' }}
                                            onClick={() => {
                                                // Auto-generate JSON path based on target map path
                                                if (tempZoneConfig.targetMap) {
                                                    const basePath = tempZoneConfig.targetMap.replace(/\.(webp|png|jpg|jpeg)$/i, '.json');
                                                    setTempZoneConfig({ ...tempZoneConfig, targetMapData: basePath });
                                                } else {
                                                    alert('Please set a target map first');
                                                }
                                            }}
                                        >
                                            🔧 Auto-generate from Target Map
                                        </button>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button className="action-button" onClick={() => setConfigModalOpen(false)}>
                                        Cancel
                                    </button>
                                    <button className="action-button primary" onClick={handleSaveZone}>
                                        Save Zone
                                    </button>
                                </div>
                            </div>
                        </Draggable>
                    </div>
                )}
                {/* In-App Server File Browser */}
                <ServerFilePicker
                    isOpen={isPickerOpen}
                    onClose={() => setIsPickerOpen(false)}
                    initialPath="root"
                    onSelect={(selectedPath) => {
                        console.log(`[LevelsPanel] Selected ${pickingFor} from Server Picker:`, selectedPath);
                        setTempZoneConfig(prev => ({ ...prev, [pickingFor]: selectedPath }));
                    }}
                />
            </div>
        </Draggable>
    );
};

export default LevelsPanel;
