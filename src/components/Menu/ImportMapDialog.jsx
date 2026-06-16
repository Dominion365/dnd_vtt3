import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Draggable from 'react-draggable';
import { useGame } from '../../context/GameContext/index';
import ServerFilePicker from '../WallDrawing/ServerFilePicker';
import './ImportMapDialog.css';

const ImportMapDialog = ({ isOpen, onClose, onImport }) => {
    const { state, dispatch } = useGame();
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [fileType, setFileType] = useState('image'); // 'image' or 'video'
    const [isDragActive, setIsDragActive] = useState(false);
    const [isFilePickerOpen, setIsFilePickerOpen] = useState(false);
    const [mediaDimensions, setMediaDimensions] = useState({ width: 0, height: 0 });

    // Grid Configuration State
    const [gridSize, setGridSize] = useState(60);
    const [gridOffsetX, setGridOffsetX] = useState(0);
    const [gridOffsetY, setGridOffsetY] = useState(0);
    const [gridColor, setGridColor] = useState(state.settings?.gridColor || '#000000');
    const [gridOpacity, setGridOpacity] = useState(0.4);
    const [gridColumns, setGridColumns] = useState(20);
    const [gridRows, setGridRows] = useState(20);

    // Interactive Preview State
    const [previewScale, setPreviewScale] = useState(1);
    const [previewPan, setPreviewPan] = useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const [lastPosition, setLastPosition] = useState({ x: 0, y: 0 });

    const fileInputRef = useRef(null);
    const previewContainerRef = useRef(null);
    const mediaRef = useRef(null);
    const nodeRef = useRef(null);
    const moveIntervalRef = useRef(null);

    const tokenImage = '/assets/characterportraits/default_character_token.webp';

    // Reset state when dialog opens/closes
    useEffect(() => {
        if (!isOpen) {
            setSelectedFile(null);
            setFilePreview(null);
            setGridSize(60);
            setGridOffsetX(0);
            setGridOffsetY(0);
            setPreviewScale(1);
            setPreviewPan({ x: 0, y: 0 });
        } else {
            // Apply current grid color from settings when opening
            setGridColor(state.settings?.gridColor || '#000000');
        }
    }, [isOpen, state.settings?.gridColor]);

    // Handle file selection
    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        processFile(file);
    };

    const processFile = (file) => {
        if (!file) return;

        // Handle both native File objects and server paths (strings)
        if (typeof file === 'string') {
            const isVideo = file.match(/\.(mp4|webm|ogg|mov)$/i);
            const fileName = file.split(/[\\/]/).pop();

            setSelectedFile({ name: fileName, path: file, isServerPath: true });
            setFileType(isVideo ? 'video' : 'image');

            // If the picker already returned a web path under /assets/, use
            // it directly — it's fetchable by everyone. Otherwise fall back
            // to the Vite /local-source/ relay for absolute filesystem paths
            // (dev mode only).
            const previewUrl = file.startsWith('/assets/')
                ? file
                : `/local-source/${encodeURIComponent(file)}`;
            setFilePreview(previewUrl);
            return;
        }

        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');

        if (!isImage && !isVideo) {
            alert('Please select a valid image or video file.');
            return;
        }

        setSelectedFile(file);
        setFileType(isImage ? 'image' : 'video');
        const url = URL.createObjectURL(file);
        setFilePreview(url);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragActive(true);
        } else if (e.type === 'dragleave') {
            setIsDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    };

    const handleMediaLoad = (e) => {
        const media = e.target;
        const naturalWidth = media.naturalWidth || media.videoWidth;
        const naturalHeight = media.naturalHeight || media.videoHeight;
        setMediaDimensions({ width: naturalWidth, height: naturalHeight });

        const estimatedCols = Math.ceil(naturalWidth / gridSize);
        const estimatedRows = Math.ceil(naturalHeight / gridSize);
        setGridColumns(estimatedCols);
        setGridRows(estimatedRows);

        // Initial fit to preview
        if (previewContainerRef.current) {
            const container = previewContainerRef.current;
            const fitScale = Math.min(
                container.clientWidth / naturalWidth,
                container.clientHeight / naturalHeight
            );
            setPreviewScale(fitScale * 0.9);
        }
    };

    // Zoom and Pan Handlers
    const handleWheel = (e) => {
        if (!filePreview) return;
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setPreviewScale(prev => Math.max(0.1, Math.min(5, prev * delta)));
    };

    const handleMouseDown = (e) => {
        if (!filePreview || e.button !== 0) return;
        setIsPanning(true);
        setLastPosition({ x: e.clientX, y: e.clientY });
    };

    const handleMouseMove = useCallback((e) => {
        if (!isPanning) return;
        const dx = e.clientX - lastPosition.x;
        const dy = e.clientY - lastPosition.y;
        setPreviewPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        setLastPosition({ x: e.clientX, y: e.clientY });
    }, [isPanning, lastPosition]);

    const handleMouseUp = () => {
        setIsPanning(false);
    };

    useEffect(() => {
        if (isPanning) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        } else {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isPanning, handleMouseMove]);

    // Touch Handlers for Pinch Zoom
    const [touchStartDist, setTouchStartDist] = useState(0);
    const handleTouchStart = (e) => {
        if (e.touches.length === 2) {
            const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            );
            setTouchStartDist(dist);
        } else if (e.touches.length === 1) {
            setLastPosition({ x: e.touches[0].clientX, y: e.touches[0].clientY });
            setIsPanning(true);
        }
    };

    const handleTouchMove = (e) => {
        if (e.touches.length === 2 && touchStartDist > 0) {
            e.preventDefault(); // CRITICAL: Stop browser pinch-zoom
            const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            );

            const delta = dist / touchStartDist;
            if (Math.abs(1 - delta) > 0.01) { // Threshold to prevent jitter
                setPreviewScale(prev => Math.max(0.1, Math.min(5, prev * delta)));
                setTouchStartDist(dist);
            }
        } else if (e.touches.length === 1 && isPanning) {
            e.preventDefault(); // Stop scrolling
            const dx = e.touches[0].clientX - lastPosition.x;
            const dy = e.touches[0].clientY - lastPosition.y;
            setPreviewPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
            setLastPosition({ x: e.touches[0].clientX, y: e.touches[0].clientY });
        }
    };

    // Grid Alignment Arrows
    const moveGrid = useCallback((direction) => {
        const step = 1;
        if (direction === 'up') setGridOffsetY(prev => prev - step);
        if (direction === 'down') setGridOffsetY(prev => prev + step);
        if (direction === 'left') setGridOffsetX(prev => prev - step);
        if (direction === 'right') setGridOffsetX(prev => prev + step);
    }, []);

    const startMovingGrid = (direction) => {
        moveGrid(direction);
        if (moveIntervalRef.current) clearInterval(moveIntervalRef.current);
        moveIntervalRef.current = setInterval(() => {
            moveGrid(direction);
        }, 50); // fast repeat
    };

    const stopMovingGrid = () => {
        if (moveIntervalRef.current) {
            clearInterval(moveIntervalRef.current);
            moveIntervalRef.current = null;
        }
    };

    // Clean up interval on unmount
    useEffect(() => {
        return () => {
            if (moveIntervalRef.current) clearInterval(moveIntervalRef.current);
        };
    }, []);

    const handleImportAction = async (enterDrawMode = false) => {
        if (!selectedFile) return;

        const gridConfig = {
            gridSize,
            gridOffsetX,
            gridOffsetY,
            gridColumns,
            gridRows,
            gridColor,
            mapPixelWidth: mediaDimensions.width,
            mapPixelHeight: mediaDimensions.height
        };

        try {
            // Handle Server Paths (Bypass Electron API requirement if path is already local-source compatible)
            if (selectedFile.isServerPath) {
                // Prefer a web path (/assets/...) so every client can fetch it.
                // Fall back to the Vite /local-source/ relay for absolute
                // filesystem paths returned by the dev-mode picker.
                let mapValue;
                if (selectedFile.path.startsWith('/assets/')) {
                    mapValue = selectedFile.path;
                } else if (selectedFile.path.startsWith('/local-source/')) {
                    mapValue = selectedFile.path;
                } else {
                    mapValue = `/local-source/${encodeURIComponent(selectedFile.path)}`;
                }

                onImport({
                    success: true,
                    path: mapValue,
                    value: mapValue,
                    gridConfig,
                    name: selectedFile.name
                });

                if (enterDrawMode) {
                    dispatch({ type: 'ENTER_WALL_DRAWING_MODE', payload: { active: true } });
                }
                onClose();
                return;
            }

            // Fallback to Electron API for native file objects
            if (window.electronAPI) {
                const result = await window.electronAPI.importMap({
                    filePath: selectedFile.path,
                    fileName: selectedFile.name,
                    gridConfig
                });

                if (result.success) {
                    onImport({
                        ...result,
                        gridConfig,
                        name: selectedFile.name
                    });

                    if (enterDrawMode) {
                        dispatch({ type: 'ENTER_WALL_DRAWING_MODE', payload: { active: true } });
                    }
                    onClose();
                }
            } else {
                alert('Native file import is only available in the desktop application. Please use the server file browser.');
            }
        } catch (error) {
            console.error('Import failed:', error);
            alert('Failed to import map.');
        }
    };

    if (!isOpen) return null;

    const dialogContent = (
        <Draggable nodeRef={nodeRef} handle=".import-dialog-header" bounds="parent">
            <div className="import-map-dialog-container" ref={nodeRef}>
                <div className="import-dialog-header">
                    <div className="header-icon">🗺️</div>
                    <h2>Import & Configure Map</h2>
                    <button className="dialog-close-btn" onClick={onClose}>×</button>
                </div>

                <div className="import-dialog-body">
                    <div
                        className="preview-section"
                        ref={previewContainerRef}
                        onWheel={handleWheel}
                        onMouseDown={handleMouseDown}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={() => setIsPanning(false)}
                    >
                        {filePreview ? (
                            <div
                                className="preview-transform-wrapper"
                                style={{
                                    transform: `translate(${previewPan.x}px, ${previewPan.y}px) scale(${previewScale})`,
                                    cursor: isPanning ? 'grabbing' : 'grab'
                                }}
                            >
                                {fileType === 'image' ? (
                                    <img src={filePreview} className="media-preview" onLoad={handleMediaLoad} draggable="false" />
                                ) : (
                                    <video src={filePreview} className="media-preview" onLoadedMetadata={handleMediaLoad} autoPlay loop muted />
                                )}

                                {/* Grid Overlay */}
                                <div className="grid-overlay" style={{
                                    width: mediaDimensions.width,
                                    height: mediaDimensions.height,
                                    backgroundImage: `
                                        linear-gradient(to right, ${gridColor} 1px, transparent 1px),
                                        linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)
                                    `,
                                    backgroundSize: `${gridSize}px ${gridSize}px`,
                                    backgroundPosition: `${gridOffsetX}px ${gridOffsetY}px`,
                                    opacity: gridOpacity,
                                    border: `1px solid ${gridColor}`
                                }}>
                                    {/* Scale Reference Token */}
                                    <div className="scale-ref-token" style={{
                                        width: gridSize - 2,
                                        height: gridSize - 2,
                                        left: gridOffsetX + gridSize * 2 + 1,
                                        top: gridOffsetY + gridSize * 2 + 1,
                                        backgroundImage: `url(${tokenImage})`,
                                        border: `2px solid gold`
                                    }} />
                                </div>
                            </div>
                        ) : (
                            <div
                                className={`upload-placeholder ${isDragActive ? 'active' : ''}`}
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                                onClick={() => setIsFilePickerOpen(true)}
                            >
                                <div className="p-icon">📤</div>
                                <h3>Drop Map Image/Video</h3>
                                <p>Drag and drop or click to browse</p>
                            </div>
                        )}

                        <input type="file" ref={fileInputRef} hidden accept="image/*,video/*" onChange={handleFileSelect} />

                        {filePreview && (
                            <div className="preview-controls">
                                <div className="zoom-info">Zoom: {Math.round(previewScale * 100)}%</div>
                                <div className="pan-reset" onClick={() => { setPreviewScale(1); setPreviewPan({ x: 0, y: 0 }); }}>Reset View</div>
                            </div>
                        )}
                    </div>

                    <div className="settings-section">
                        <div className="grid-controls-panel">
                            <h3>Grid Calibration</h3>

                            <div className="control-card">
                                <label>Cell Size</label>
                                <div className="card-input-row">
                                    <input type="range" min="20" max="250" value={gridSize} onChange={(e) => setGridSize(parseInt(e.target.value))} />
                                    <input type="number" value={gridSize} onChange={(e) => setGridSize(parseInt(e.target.value))} />
                                </div>
                            </div>

                            <div className="control-card">
                                <label>Grid Offset Alignment</label>
                                <div className="alignment-grid-container">
                                    <div className="offset-values">
                                        <span>X: {gridOffsetX}px</span>
                                        <span>Y: {gridOffsetY}px</span>
                                    </div>
                                    <div className="arrow-controls">
                                        <button
                                            className="arrow-btn up"
                                            onMouseDown={() => startMovingGrid('up')}
                                            onMouseUp={stopMovingGrid}
                                            onMouseLeave={stopMovingGrid}
                                            onTouchStart={(e) => { e.preventDefault(); startMovingGrid('up'); }}
                                            onTouchEnd={stopMovingGrid}
                                        >▲</button>
                                        <div className="arrow-row">
                                            <button
                                                className="arrow-btn left"
                                                onMouseDown={() => startMovingGrid('left')}
                                                onMouseUp={stopMovingGrid}
                                                onMouseLeave={stopMovingGrid}
                                                onTouchStart={(e) => { e.preventDefault(); startMovingGrid('left'); }}
                                                onTouchEnd={stopMovingGrid}
                                            >◀</button>
                                            <button className="arrow-btn center" onClick={() => { setGridOffsetX(0); setGridOffsetY(0); }}>•</button>
                                            <button
                                                className="arrow-btn right"
                                                onMouseDown={() => startMovingGrid('right')}
                                                onMouseUp={stopMovingGrid}
                                                onMouseLeave={stopMovingGrid}
                                                onTouchStart={(e) => { e.preventDefault(); startMovingGrid('right'); }}
                                                onTouchEnd={stopMovingGrid}
                                            >▶</button>
                                        </div>
                                        <button
                                            className="arrow-btn down"
                                            onMouseDown={() => startMovingGrid('down')}
                                            onMouseUp={stopMovingGrid}
                                            onMouseLeave={stopMovingGrid}
                                            onTouchStart={(e) => { e.preventDefault(); startMovingGrid('down'); }}
                                            onTouchEnd={stopMovingGrid}
                                        >▼</button>
                                    </div>
                                </div>
                            </div>

                            <div className="control-card">
                                <label>Visuals</label>
                                <div className="card-input-row">
                                    <input type="color" value={gridColor} onChange={(e) => setGridColor(e.target.value)} />
                                    <input type="range" min="0" max="1" step="0.1" value={gridOpacity} onChange={(e) => setGridOpacity(parseFloat(e.target.value))} />
                                </div>
                            </div>
                        </div>

                        <div className="action-panel">
                            <button className="btn-save" onClick={() => handleImportAction(false)} disabled={!selectedFile}>
                                💾 Save Map
                            </button>
                            <button className="btn-draw" onClick={() => handleImportAction(true)} disabled={!selectedFile}>
                                🏗️ Import & Draw Walls
                            </button>
                            <button className="btn-cancel" onClick={onClose}>Cancel</button>
                        </div>
                    </div>
                </div>
            </div>
        </Draggable>
    );

    return createPortal(
        <div className="import-dialog-portal-overlay">
            {dialogContent}

            {/* Server File Browser Integration */}
            <ServerFilePicker
                isOpen={isFilePickerOpen}
                onClose={() => setIsFilePickerOpen(false)}
                onSelect={(path) => {
                    processFile(path);
                    setIsFilePickerOpen(false);
                }}
                initialPath="root"
            />
        </div>,
        document.body
    );
};

export default ImportMapDialog;
