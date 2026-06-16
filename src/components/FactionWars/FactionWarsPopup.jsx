/**
 * FactionWarsPopup.jsx — Reusable HUD-anchored draggable popup
 * 
 * Spawns adjacent to the character's HUD corner (if HUDs are active),
 * or centered on screen. Draggable by the header bar.
 */

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useGame } from '../../context/GameContext/index.js';

/**
 * Find which HUD corner a character is assigned to.
 */
function findCharacterHudCorner(charId, gameState) {
    if (!charId) return null;
    if (gameState.settings?.showPlayerHUDs === false) return null;

    const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
    for (const corner of corners) {
        const hudSettings = gameState.gauntletHudSettings?.[corner] || {};
        if (hudSettings.assignedCharacterId === charId) return corner;
    }

    // Also check character's hudCorner property
    if (gameState.playerCharacters instanceof Map) {
        const char = gameState.playerCharacters.get(charId);
        if (char?.hudCorner) return char.hudCorner;
    }

    return null;
}

/**
 * Calculate initial spawn position based on HUD corner.
 * HUDs are 340px wide, scaled at ~0.5 → ~170px rendered.
 * Popup always spawns on the INBOARD side of the HUD (toward screen center):
 *   - Left HUDs → popup to the right
 *   - Right HUDs → popup to the left
 *   - Top HUDs → popup below the HUD (above from rotated player's view)
 *   - Bottom HUDs → popup above the HUD
 * Final position is clamped to viewport so nothing goes off-screen.
 */
function getSpawnPosition(corner, popupWidth = 300) {
    const hudW = 170;   // rendered width at ~0.5 scale
    const hudH = 210;   // rendered height at ~0.5 scale
    const gap = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let x, y;
    switch (corner) {
        case 'topLeft':
            // HUD sits top-left. Popup goes to the RIGHT and slightly below
            x = 8 + hudW + gap;
            y = 8 + gap;
            break;
        case 'topRight':
            // HUD sits top-right. Popup goes to the LEFT and slightly below
            x = vw - 8 - hudW - gap - popupWidth;
            y = 8 + gap;
            break;
        case 'bottomLeft':
            // HUD sits bottom-left. Popup goes to the RIGHT and above
            x = 8 + hudW + gap;
            y = vh - hudH - gap - 180;
            break;
        case 'bottomRight':
            // HUD sits bottom-right. Popup goes to the LEFT and above
            x = vw - 8 - hudW - gap - popupWidth;
            y = vh - hudH - gap - 180;
            break;
        default:
            x = Math.round((vw - popupWidth) / 2);
            y = Math.round(vh * 0.3);
            break;
    }

    // Clamp to viewport
    x = Math.max(4, Math.min(x, vw - popupWidth - 4));
    y = Math.max(4, Math.min(y, vh - 80));

    return { x, y };
}

/**
 * FactionWarsPopup — A draggable, HUD-anchored popup window.
 * 
 * @param {string} characterId - Character this popup relates to (for HUD anchoring)
 * @param {string} title - Popup title (shown in drag bar)
 * @param {string} icon - Emoji icon for the title bar
 * @param {Function} onClose - Close handler
 * @param {number} width - Popup width in px (default 300)
 * @param {boolean} noOverlay - If true, no background overlay (default false)
 * @param {React.ReactNode} children - Popup body content
 */
const FactionWarsPopup = ({ characterId, title, icon, onClose, width = 300, noOverlay = false, children }) => {
    const { state: gameState } = useGame();
    const popupRef = useRef(null);
    const dragRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

    // Find HUD corner and calculate initial position
    const corner = useMemo(() => findCharacterHudCorner(characterId, gameState), [characterId, gameState]);
    const initialPos = useMemo(() => getSpawnPosition(corner, width), [corner, width]);
    const isRotated = corner === 'topLeft' || corner === 'topRight';

    const [pos, setPos] = useState(initialPos);

    // Reset position when corner changes
    useEffect(() => {
        setPos(getSpawnPosition(corner, width));
    }, [corner, width]);

    // Clamp to viewport
    const clamp = useCallback((x, y) => {
        const maxX = window.innerWidth - width - 10;
        const maxY = window.innerHeight - 60;
        return {
            x: Math.max(0, Math.min(x, maxX)),
            y: Math.max(0, Math.min(y, maxY)),
        };
    }, [width]);

    // ─── Mouse Drag ───
    const handleMouseDown = useCallback((e) => {
        e.preventDefault();
        dragRef.current = { dragging: true, startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };

        const handleMouseMove = (e) => {
            if (!dragRef.current.dragging) return;
            let dx = e.clientX - dragRef.current.startX;
            let dy = e.clientY - dragRef.current.startY;
            // Invert drag direction for rotated (top-corner) popups
            if (isRotated) { dx = -dx; dy = -dy; }
            setPos(clamp(dragRef.current.origX + dx, dragRef.current.origY + dy));
        };

        const handleMouseUp = () => {
            dragRef.current.dragging = false;
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }, [pos, clamp]);

    // ─── Touch Drag ───
    const handleTouchStart = useCallback((e) => {
        const touch = e.touches[0];
        dragRef.current = { dragging: true, startX: touch.clientX, startY: touch.clientY, origX: pos.x, origY: pos.y };

        const handleTouchMove = (e) => {
            if (!dragRef.current.dragging) return;
            const touch = e.touches[0];
            let dx = touch.clientX - dragRef.current.startX;
            let dy = touch.clientY - dragRef.current.startY;
            // Invert drag direction for rotated (top-corner) popups
            if (isRotated) { dx = -dx; dy = -dy; }
            setPos(clamp(dragRef.current.origX + dx, dragRef.current.origY + dy));
        };

        const handleTouchEnd = () => {
            dragRef.current.dragging = false;
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
        };

        window.addEventListener('touchmove', handleTouchMove, { passive: false });
        window.addEventListener('touchend', handleTouchEnd);
    }, [pos, clamp]);

    const popup = (
        <div
            ref={popupRef}
            className={`fw-popup ${isRotated ? 'fw-popup-rotated' : ''}`}
            style={{ left: pos.x, top: pos.y, width }}
        >
            <div
                className="fw-popup-header"
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
            >
                {icon && <span className="fw-popup-icon">{icon}</span>}
                <span className="fw-popup-title">{title}</span>
                {onClose && (
                    <button className="fw-popup-close" onClick={onClose}>✕</button>
                )}
            </div>
            <div className="fw-popup-body">
                {children}
            </div>
        </div>
    );

    if (noOverlay) return popup;

    return (
        <div className="fw-popup-overlay" onClick={onClose}>
            <div onClick={e => e.stopPropagation()}>
                {popup}
            </div>
        </div>
    );
};

export { findCharacterHudCorner, getSpawnPosition };
export default FactionWarsPopup;
