import React, { useEffect, useRef } from 'react';
import './TokenContextMenu.css'; // Reuse existing styles

const FloorItemContextMenu = ({ position, item, onClose, onAction, isFlipped = false, characters = [] }) => {
    const menuRef = useRef(null);

    // Handle clicks outside the menu
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                onClose();
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside, { passive: true });
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    return (
        <div
            ref={menuRef}
            className="token-context-menu"
            style={{
                position: 'absolute',
                left: `${position.x}px`,
                top: `${position.y}px`,
                zIndex: 10000,
                transform: `translate(-50%, -50%) ${isFlipped ? 'rotate(180deg)' : ''}`
            }}
        >
            <div className="context-menu-header">
                <span className="entity-name">{item.name || 'Floor Item'}</span>
                <span className="entity-size">Floor Item</span>
            </div>

            <div className="context-menu-items">
                {/* If there's a selected character, show general Pick Up */}
                <button
                    className="context-menu-item"
                    onClick={(e) => {
                        e.stopPropagation();
                        onAction('pickup');
                        onClose();
                    }}
                >
                    <span style={{ marginRight: '8px' }}>✋</span> Pick Up
                </button>

                {/* Option to clear/remove from floor without adding to inventory */}
                <button
                    className="context-menu-item"
                    onClick={(e) => {
                        e.stopPropagation();
                        onAction('remove');
                        onClose();
                    }}
                >
                    <span style={{ marginRight: '8px' }}>🗑️</span> Clear Item
                </button>

                {/* Submenu or list for Adding to specific inventory could go here if needed, 
            but for now we'll match the plan of Pick Up (to selected) vs Remove */}
            </div>
        </div>
    );
};

export default FloorItemContextMenu;
