import React from 'react';
import './Gauntlet.css';

const CrowdFavorBar = ({ favor }) => {
    // 0-100 scale
    // 0-20: Uninterested (Grey)
    // 20-40: Watching (Blue)
    // 40-60: Applauding (Green)
    // 60-80: Roaring (Orange)
    // 80-100: Frenzied (Red/Gold)

    let color = '#555';
    let text = 'Uninterested';
    let pulse = false;

    if (favor >= 80) { color = '#ff4444'; text = 'FRENZIED'; pulse = true; }
    else if (favor >= 60) { color = '#ffa500'; text = 'Roaring'; }
    else if (favor >= 40) { color = '#4caf50'; text = 'Applauding'; }
    else if (favor >= 20) { color = '#2196f3'; text = 'Watching'; }

    return (
        <div className="crowd-favor-container">
            <div className="crowd-favor-label">Crowd Favor: {text}</div>
            <div className="crowd-favor-bar-bg">
                <div
                    className={`crowd-favor-bar-fill ${pulse ? 'pulse' : ''}`}
                    style={{
                        width: `${favor}%`,
                        backgroundColor: color,
                        boxShadow: pulse ? `0 0 10px ${color}` : 'none'
                    }}
                ></div>
            </div>
            {/* Markers for thresholds */}
            <div className="crowd-favor-marker" style={{left: '20%'}}></div>
            <div className="crowd-favor-marker" style={{left: '40%'}}></div>
            <div className="crowd-favor-marker" style={{left: '60%'}}></div>
            <div className="crowd-favor-marker" style={{left: '80%'}}></div>
        </div>
    );
};

export default CrowdFavorBar;
