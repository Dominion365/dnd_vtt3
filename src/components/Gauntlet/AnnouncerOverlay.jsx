import React, { useEffect, useState } from 'react';
import './Gauntlet.css';

const AnnouncerOverlay = ({ message, subtext, type = 'info', duration = 3000, onComplete }) => {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        setVisible(true);
        const timer = setTimeout(() => {
            setVisible(false);
            if (onComplete) onComplete();
        }, duration);
        return () => clearTimeout(timer);
    }, [message, duration, onComplete]);

    if (!visible || !message) return null;

    return (
        <div className={`announcer-overlay ${type}`}>
            <div className="announcer-content">
                <div className="announcer-title">{message}</div>
                {subtext && <div className="announcer-subtext">{subtext}</div>}
            </div>
        </div>
    );
};

export default AnnouncerOverlay;
