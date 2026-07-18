import React, { useCallback, useEffect, useRef, useState } from 'react';
import './Gauntlet.css';

const AnnouncerContent = ({ message, subtext }) => (
    <div className="announcer-content">
        <div className="announcer-title">{message}</div>
        {subtext && <div className="announcer-subtext">{subtext}</div>}
    </div>
);

const AnnouncerOverlay = ({ message, subtext, type = 'info', duration = 3000, onComplete }) => {
    const [visible, setVisible] = useState(true);
    const [fadingOut, setFadingOut] = useState(false);
    const dismissedRef = useRef(false);
    const onCompleteRef = useRef(onComplete);

    useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);

    const dismiss = useCallback(() => {
        if (dismissedRef.current) return;
        dismissedRef.current = true;
        setFadingOut(true);

        setTimeout(() => {
            setVisible(false);
            onCompleteRef.current?.();
        }, 500);
    }, []);

    useEffect(() => {
        setVisible(true);
        setFadingOut(false);
        dismissedRef.current = false;
        const timer = setTimeout(dismiss, duration);
        return () => clearTimeout(timer);
    }, [message, duration, dismiss]);

    if (!visible || !message) return null;

    return (
        <div className={`announcer-overlay ${type} ${fadingOut ? 'fade-out' : 'fade-in'}`}>
            <div className="announcer-panel announcer-panel-top">
                <AnnouncerContent message={message} subtext={subtext} />
            </div>
            <div className="announcer-panel announcer-panel-bottom">
                <AnnouncerContent message={message} subtext={subtext} />
            </div>
        </div>
    );
};

export default AnnouncerOverlay;
