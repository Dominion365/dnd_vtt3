import React from 'react';
import './Gauntlet.css';

// Renders a speech bubble relative to a grid position
// We need access to grid cell size to position it correctly
const SpeechBubble = ({ text, x, y, duration, gridSize = 60 }) => {
    // Calculate pixel position
    // x/y are grid coordinates
    // Adjust to center over token
    const left = x * gridSize + (gridSize / 2);
    const top = y * gridSize - 10; // Slightly above token

    return (
        <div
            className="speech-bubble"
            style={{
                left: `${left}px`,
                top: `${top}px`,
                animationDuration: `${duration}ms`
            }}
        >
            {text}
            <div className="speech-bubble-arrow"></div>
        </div>
    );
};

export default SpeechBubble;
