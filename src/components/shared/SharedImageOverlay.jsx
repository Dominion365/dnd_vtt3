import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { useGame } from '../../context/GameContext';
import networkManager from '../../systems/NetworkManager';
import './SharedImageOverlay.css';

const FullscreenHandoutOverlay = ({ imageData }) => {
    const { state, dispatch } = useGame();
    const role = state.networkState?.role;
    const connected = !!state.networkState?.connected;
    const isGM = !connected || role === 'gamemaster';
    const [flipped, setFlipped] = useState(false);

    const dismissForMe = useCallback(() => {
        dispatch({ type: 'HIDE_SHARED_IMAGE', payload: imageData.id });
    }, [imageData.id, dispatch]);

    const closeForEveryone = useCallback(() => {
        if (connected) {
            networkManager.send({
                type: 'HIDE_IMAGE_FROM_PLAYERS',
                payload: { imageId: imageData.id }
            });
        }
        dispatch({ type: 'HIDE_SHARED_IMAGE', payload: imageData.id });
    }, [connected, imageData.id, dispatch]);

    const toggleFlip = useCallback(() => setFlipped(f => !f), []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') {
                dismissForMe();
            } else if (e.key === 'Tab') {
                e.preventDefault();
                toggleFlip();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [dismissForMe, toggleFlip]);

    return (
        <div className="shared-image-fullscreen" role="dialog" aria-modal="true">
            <img
                src={imageData.url}
                alt="Handout"
                className={`shared-image-fullscreen-img${flipped ? ' flipped' : ''}`}
            />
            {isGM && connected && (
                <button
                    className="shared-image-fullscreen-close-all"
                    onClick={closeForEveryone}
                    title="Close for everyone"
                >
                    Close for all
                </button>
            )}
            <button
                className="shared-image-fullscreen-flip"
                onClick={toggleFlip}
                title="Rotate 180° (Tab)"
            >
                ⟲
            </button>
            <button
                className="shared-image-fullscreen-close"
                onClick={dismissForMe}
                title={isGM ? 'Dismiss for me only (Esc)' : 'Dismiss (Esc)'}
            >
                ✖
            </button>
            {!isGM && (
                <div className="shared-image-fullscreen-hint">
                    Dismiss removes this from your view only. The GM controls when it closes for everyone.
                </div>
            )}
        </div>
    );
};

/**
 * A single draggable/minimizable shared image window.
 */
const SharedImageWindow = ({ imageData, zIndexBase }) => {
    const { state, dispatch } = useGame();
    const [position, setPosition] = useState(imageData.position || { x: 200, y: 100 });
    const [isMinimized, setIsMinimized] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [zIndex, setZIndex] = useState(zIndexBase);

    // Extract a display name from the image URL
    const getDisplayName = (url) => {
        if (!url) return 'Image';
        const parts = url.split('/');
        const filename = parts[parts.length - 1];
        // Remove extension and clean up
        return filename.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
    };

    const handleMouseDown = useCallback((e) => {
        // Only drag from the header
        if (!e.target.closest('.shared-image-window-header')) return;

        const newZ = (state.maxWindowZIndex || 10000) + 1;
        setZIndex(newZ);
        dispatch({ type: 'UPDATE_MAX_WINDOW_ZINDEX', payload: newZ });

        setIsDragging(true);
        setDragOffset({
            x: e.clientX - position.x,
            y: e.clientY - position.y
        });
        e.preventDefault();
    }, [position, state.maxWindowZIndex, dispatch]);

    const handleMouseMove = useCallback((e) => {
        if (!isDragging) return;
        setPosition({
            x: Math.max(0, e.clientX - dragOffset.x),
            y: Math.max(0, e.clientY - dragOffset.y)
        });
        e.preventDefault();
    }, [isDragging, dragOffset]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            return () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, handleMouseMove, handleMouseUp]);

    const handleClose = () => {
        dispatch({ type: 'HIDE_SHARED_IMAGE', payload: imageData.id });
    };

    const handleMinimize = () => {
        setIsMinimized(!isMinimized);
    };

    return (
        <div
            className={`shared-image-window ${isMinimized ? 'minimized' : ''}`}
            style={{
                left: position.x,
                top: position.y,
                zIndex,
                position: 'fixed'
            }}
            onMouseDown={handleMouseDown}
        >
            {/* Header */}
            <div className="shared-image-window-header">
                <div className="shared-image-window-title-area">
                    <span className="shared-image-window-icon">🖼️</span>
                    <div className="shared-image-window-title">{getDisplayName(imageData.url)}</div>
                </div>
                <div className="shared-image-window-controls">
                    <button
                        className="shared-image-window-btn"
                        onClick={handleMinimize}
                        title={isMinimized ? 'Maximize' : 'Minimize'}
                    >
                        {isMinimized ? '🗖' : '🗕'}
                    </button>
                    <button
                        className="shared-image-window-btn close-btn"
                        onClick={handleClose}
                        title="Close"
                    >
                        ✖
                    </button>
                </div>
            </div>

            {/* Image Body */}
            {!isMinimized && (
                <div className="shared-image-window-body">
                    <img src={imageData.url} alt="Shared visualization" className="shared-image-content" />
                </div>
            )}
        </div>
    );
};

/**
 * Renders all active shared image windows as portals.
 * No overlay/dimming — each image is an independent floating window.
 */
const SharedImageOverlay = () => {
    const { state } = useGame();

    const images = state.sharedImages || [];
    if (images.length === 0) return null;

    return ReactDOM.createPortal(
        <>
            {images.map((img, idx) => (
                img.fullscreen ? (
                    <FullscreenHandoutOverlay key={img.id} imageData={img} />
                ) : (
                    <SharedImageWindow
                        key={img.id}
                        imageData={img}
                        zIndexBase={10000 + idx}
                    />
                )
            ))}
        </>,
        document.body
    );
};

export default SharedImageOverlay;
