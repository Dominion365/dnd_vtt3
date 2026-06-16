import React, { useState, useEffect, useRef } from 'react';
import Draggable from 'react-draggable';
import './ServerFilePicker.css';

/**
 * ServerFilePicker Component
 * A modal file browser that talks to the Vite middleware to list and pick local files.
 * Provides a Foundry-style experience in a standard browser.
 */
const ServerFilePicker = ({ isOpen, onClose, onSelect, initialPath = 'root' }) => {
    const [currentPath, setCurrentPath] = useState('');
    const [parentPath, setParentPath] = useState('');
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const nodeRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            fetchFiles(initialPath);
        }
    }, [isOpen]);

    const fetchFiles = async (pathToShow) => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`/api/list-files?path=${encodeURIComponent(pathToShow)}`);
            if (!response.ok) throw new Error('Failed to list files');
            const data = await response.json();

            setCurrentPath(data.currentPath);
            setParentPath(data.parentPath);

            // Sort: Directories first, then alphabetical
            const sortedItems = data.items.sort((a, b) => {
                if (a.isDirectory && !b.isDirectory) return -1;
                if (!a.isDirectory && b.isDirectory) return 1;
                return a.name.localeCompare(b.name);
            });

            setItems(sortedItems);
        } catch (err) {
            console.error('[ServerFilePicker] Error:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleItemClick = (item) => {
        if (item.isDirectory) {
            fetchFiles(item.path);
        } else {
            onSelect(item.path);
            onClose();
        }
    };

    const navigateUp = () => {
        if (parentPath && parentPath !== currentPath) {
            fetchFiles(parentPath);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="file-picker-overlay">
            <Draggable nodeRef={nodeRef} handle=".file-picker-header">
                <div className="file-picker-content" ref={nodeRef}>
                    <div className="file-picker-header">
                        <h4>Server File Browser</h4>
                        <button className="close-button" onClick={onClose}>×</button>
                    </div>

                    <div className="file-picker-navbar">
                        <button
                            className="nav-button"
                            onClick={navigateUp}
                            disabled={!parentPath || parentPath === currentPath}
                        >
                            ⬆️ Up
                        </button>
                        <div className="current-path" title={currentPath}>
                            {currentPath.replace(/\\/g, '/')}
                        </div>
                    </div>

                    <div className="file-picker-body">
                        {loading ? (
                            <div className="picker-loading">Loading files...</div>
                        ) : error ? (
                            <div className="picker-error">Error: {error}</div>
                        ) : (
                            <div className="file-list">
                                {items.map((item, index) => (
                                    <div
                                        key={index}
                                        className={`file-item ${item.isDirectory ? 'directory' : 'file'}`}
                                        onClick={() => handleItemClick(item)}
                                    >
                                        <span className="item-icon">
                                            {item.isDirectory ? '📁' : '📄'}
                                        </span>
                                        <span className="item-name">{item.name}</span>
                                        {!item.isDirectory && (
                                            <span className="item-size">
                                                {(item.size / 1024).toFixed(1)} KB
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Draggable>
        </div>
    );
};

export default ServerFilePicker;
