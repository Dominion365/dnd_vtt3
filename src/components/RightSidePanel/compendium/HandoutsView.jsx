import React, { useState, useRef, useCallback, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useGame } from '../../../context/GameContext';
import './HandoutsView.css';

const LONG_PRESS_MS = 350;

const formatTimestamp = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const HoverPreview = ({ url, anchor }) => {
  if (!anchor) return null;
  // Position preview to the left of the compendium panel (panel is on the right).
  const right = Math.max(12, window.innerWidth - anchor.left + 12);
  const top = Math.min(
    Math.max(12, anchor.top),
    window.innerHeight - 360
  );
  return ReactDOM.createPortal(
    <div className="handouts-hover-preview" style={{ right, top }}>
      <img src={url} alt="preview" />
    </div>,
    document.body
  );
};

const HandoutsView = () => {
  const { state, dispatch } = useGame();
  const history = state.sharedImageHistory || [];
  const [previewFor, setPreviewFor] = useState(null); // { id, url, anchor }
  const longPressTimer = useRef(null);
  const longPressFired = useRef(false);

  const openFullscreen = useCallback((entry) => {
    dispatch({
      type: 'SHOW_SHARED_IMAGE',
      payload: {
        url: entry.url,
        id: `${entry.id}-reopen-${Date.now()}`,
        fullscreen: true,
        shared: false,
        fromHistory: true
      }
    });
  }, [dispatch]);

  const handleRemove = useCallback((e, id) => {
    e.stopPropagation();
    dispatch({ type: 'REMOVE_HANDOUT_FROM_HISTORY', payload: id });
  }, [dispatch]);

  const handleMouseEnter = useCallback((entry, e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPreviewFor({ id: entry.id, url: entry.url, anchor: { left: rect.left, top: rect.top } });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setPreviewFor(null);
  }, []);

  const handleTouchStart = useCallback((entry, e) => {
    longPressFired.current = false;
    const rect = e.currentTarget.getBoundingClientRect();
    clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      setPreviewFor({ id: entry.id, url: entry.url, anchor: { left: rect.left, top: rect.top } });
    }, LONG_PRESS_MS);
  }, []);

  const handleTouchEnd = useCallback((entry, e) => {
    clearTimeout(longPressTimer.current);
    if (longPressFired.current) {
      // Long-press shows preview; don't also open fullscreen.
      e.preventDefault();
      // Clear preview a moment later so user sees it briefly before tap-away closes it.
      return;
    }
  }, []);

  const handleTouchCancel = useCallback(() => {
    clearTimeout(longPressTimer.current);
  }, []);

  // Dismiss mobile preview when tapping elsewhere.
  useEffect(() => {
    if (!previewFor) return;
    const onDocTouch = () => setPreviewFor(null);
    document.addEventListener('touchstart', onDocTouch, { passive: true });
    return () => document.removeEventListener('touchstart', onDocTouch);
  }, [previewFor]);

  return (
    <div className="compendium-view handouts-view">
      <div className="handouts-header">
        <div className="handouts-title">
          Handouts <span className="handouts-count">({history.length})</span>
        </div>
        {history.length > 0 && (
          <button
            className="handouts-clear-btn"
            onClick={() => {
              if (window.confirm('Clear handout history? The images will remain visible if already open.')) {
                dispatch({ type: 'CLEAR_HANDOUT_HISTORY' });
              }
            }}
            title="Clear handout history"
          >
            Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="handouts-empty">
          No handouts yet. When the GM shares an image with players, it will appear here so you can reopen it any time.
        </div>
      ) : (
        <div className="handouts-list">
          {history.map((entry) => (
            <button
              key={entry.id}
              className="handouts-item"
              onClick={() => {
                if (longPressFired.current) {
                  longPressFired.current = false;
                  return;
                }
                openFullscreen(entry);
              }}
              onMouseEnter={(e) => handleMouseEnter(entry, e)}
              onMouseLeave={handleMouseLeave}
              onTouchStart={(e) => handleTouchStart(entry, e)}
              onTouchEnd={(e) => handleTouchEnd(entry, e)}
              onTouchCancel={handleTouchCancel}
              onTouchMove={handleTouchCancel}
              title="Click to reopen · Hover/long-press for preview"
            >
              <div className="handouts-thumb">
                <img src={entry.url} alt={entry.name || 'Handout'} loading="lazy" />
              </div>
              <div className="handouts-meta">
                <div className="handouts-name">{entry.name || 'Handout'}</div>
                <div className="handouts-time">{formatTimestamp(entry.timestamp)}</div>
              </div>
              <span
                className="handouts-remove"
                role="button"
                tabIndex={0}
                onClick={(e) => handleRemove(e, entry.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleRemove(e, entry.id);
                }}
                title="Remove from history"
              >
                ✖
              </span>
            </button>
          ))}
        </div>
      )}

      {previewFor && <HoverPreview url={previewFor.url} anchor={previewFor.anchor} />}
    </div>
  );
};

export default HandoutsView;
