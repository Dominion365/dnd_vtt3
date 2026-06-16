import React, { useState, useCallback, useEffect, useRef } from 'react';
import Draggable from 'react-draggable';
import { useGame } from '../../context/GameContext';
import { loadOpenCV, isOpenCVReady, detectWalls, getEdgePreview } from '../../utils/wallDetection';
import './WallDetectionPanel.css';

const WallDetectionPanel = ({ canvasRef, videoRef }) => {
  const { state, dispatch } = useGame();
  const { wallDetectionState, wallDrawingMode } = state;
  const [localError, setLocalError] = useState(null);
  const [loadingOpenCV, setLoadingOpenCV] = useState(false);
  const panelRef = useRef(null);

  if (!wallDetectionState) {
    console.warn('[WallDetectionPanel] wallDetectionState missing from state');
    return null;
  }

  // Load OpenCV on mount
  useEffect(() => {
    const initOpenCV = async () => {
      if (!isOpenCVReady()) {
        setLoadingOpenCV(true);
        try {
          await loadOpenCV();
          dispatch({ type: 'SET_OPENCV_READY', payload: true });
        } catch (error) {
          console.error('[WallDetectionPanel] Failed to load OpenCV:', error);
          setLocalError('Failed to load OpenCV.js. Please try again.');
        } finally {
          setLoadingOpenCV(false);
        }
      } else {
        dispatch({ type: 'SET_OPENCV_READY', payload: true });
      }
    };

    initOpenCV();
  }, [dispatch]);

  // Get image source from canvas or video
  const getImageSource = useCallback(() => {
    // Try to find video element for animated maps (.webm)
    // GameBoard uses .battlemap-container with video.map-video
    const videoElement = document.querySelector('.battlemap-container video.map-video');
    if (videoElement && !videoElement.paused && videoElement.readyState >= 2) {
      console.log('[WallDetection] Found video element, readyState:', videoElement.readyState);
      return videoElement;
    }

    // Try props if provided
    if (videoRef?.current && !videoRef.current.paused) {
      return videoRef.current;
    }

    // Fall back to canvas - GameBoard uses canvas.game-canvas
    const canvasElement = document.querySelector('.battlemap-container canvas.game-canvas');
    if (canvasElement) {
      console.log('[WallDetection] Found canvas element');
      return canvasElement;
    }

    // Try props if provided
    if (canvasRef?.current) {
      return canvasRef.current;
    }

    console.log('[WallDetection] No image source found');
    return null;
  }, [canvasRef, videoRef]);

  // Run wall detection
  const handleDetect = useCallback(async () => {
    const imageSource = getImageSource();
    if (!imageSource) {
      setLocalError('No map image found. Please load a map first.');
      return;
    }

    if (!isOpenCVReady()) {
      setLocalError('OpenCV.js is not ready. Please wait...');
      return;
    }

    setLocalError(null);
    dispatch({ type: 'START_WALL_DETECTION' });

    try {
      const walls = await detectWalls(imageSource, {
        sensitivity: wallDetectionState.sensitivity,
        minLineLength: wallDetectionState.minLineLength,
        lineGap: wallDetectionState.lineGap,
        contrastBoost: wallDetectionState.contrastBoost,
        wallType: wallDrawingMode.wallType
      });

      dispatch({ type: 'WALL_DETECTION_COMPLETE', payload: { walls } });
    } catch (error) {
      console.error('[WallDetectionPanel] Detection failed:', error);
      dispatch({ type: 'WALL_DETECTION_ERROR', payload: { error: error.message } });
      setLocalError(`Detection failed: ${error.message}`);
    }
  }, [dispatch, getImageSource, wallDetectionState, wallDrawingMode.wallType]);

  // Generate edge preview
  const handleShowEdgePreview = useCallback(async () => {
    const imageSource = getImageSource();
    if (!imageSource || !isOpenCVReady()) return;

    try {
      const previewUrl = await getEdgePreview(imageSource, {
        sensitivity: wallDetectionState.sensitivity,
        contrastBoost: wallDetectionState.contrastBoost
      });
      dispatch({ type: 'SET_EDGE_PREVIEW', payload: { url: previewUrl, show: true } });
    } catch (error) {
      console.error('[WallDetectionPanel] Edge preview failed:', error);
    }
  }, [dispatch, getImageSource, wallDetectionState.sensitivity, wallDetectionState.contrastBoost]);

  // Slider change handlers
  const handleSensitivityChange = (e) => {
    dispatch({ type: 'SET_DETECTION_SENSITIVITY', payload: parseInt(e.target.value) });
  };

  const handleMinLineLengthChange = (e) => {
    dispatch({ type: 'SET_DETECTION_MIN_LINE_LENGTH', payload: parseInt(e.target.value) });
  };

  const handleLineGapChange = (e) => {
    dispatch({ type: 'SET_DETECTION_LINE_GAP', payload: parseInt(e.target.value) });
  };

  const handleContrastChange = (contrast) => {
    dispatch({ type: 'SET_DETECTION_CONTRAST', payload: contrast });
  };

  // Action handlers
  const handleAcceptAll = () => {
    dispatch({ type: 'ACCEPT_ALL_DETECTED_WALLS' });
  };

  const handleRejectAll = () => {
    dispatch({ type: 'REJECT_ALL_DETECTED_WALLS' });
  };

  const handleClear = () => {
    dispatch({ type: 'CLEAR_DETECTED_WALLS' });
  };

  const handleConfirm = () => {
    dispatch({ type: 'CONFIRM_DETECTED_WALLS' });
  };

  const handleClose = () => {
    dispatch({ type: 'TOGGLE_WALL_DETECTION' });
  };

  // Count walls by status
  const wallCounts = {
    pending: Object.values(wallDetectionState.wallStatuses).filter(s => s === 'pending').length,
    accepted: Object.values(wallDetectionState.wallStatuses).filter(s => s === 'accepted').length,
    rejected: Object.values(wallDetectionState.wallStatuses).filter(s => s === 'rejected').length,
    total: wallDetectionState.detectedWalls.length
  };

  if (!wallDetectionState.active) return null;

  return (
    <Draggable nodeRef={panelRef} handle=".detection-header">
      <div className="wall-detection-panel" ref={panelRef}>
        <div className="detection-header">
          <h3>🔍 Auto-Detect Walls</h3>
          <button className="close-button" onClick={handleClose}>×</button>
        </div>

        {/* OpenCV Status */}
        {loadingOpenCV && (
          <div className="opencv-loading">
            <span className="spinner">⏳</span> Loading OpenCV.js...
          </div>
        )}

        {!wallDetectionState.opencvReady && !loadingOpenCV && (
          <div className="opencv-error">
            ⚠️ OpenCV.js not loaded
          </div>
        )}

        {/* Error Display */}
        {localError && (
          <div className="detection-error">
            ❌ {localError}
          </div>
        )}

        {/* Parameter Sliders */}
        <div className="detection-controls">
          <div className="control-group">
            <label>
              Sensitivity: <span className="value">{wallDetectionState.sensitivity}%</span>
            </label>
            <input
              type="range"
              min="20"
              max="100"
              value={wallDetectionState.sensitivity}
              onChange={handleSensitivityChange}
              disabled={wallDetectionState.isProcessing}
            />
            <div className="hint">Higher = more edges detected</div>
          </div>

          <div className="control-group">
            <label>
              Min Line Length: <span className="value">{wallDetectionState.minLineLength}px</span>
            </label>
            <input
              type="range"
              min="20"
              max="200"
              value={wallDetectionState.minLineLength}
              onChange={handleMinLineLengthChange}
              disabled={wallDetectionState.isProcessing}
            />
          </div>

          <div className="control-group">
            <label>
              Line Gap: <span className="value">{wallDetectionState.lineGap}px</span>
            </label>
            <input
              type="range"
              min="5"
              max="50"
              value={wallDetectionState.lineGap}
              onChange={handleLineGapChange}
              disabled={wallDetectionState.isProcessing}
            />
            <div className="hint">Max gap to merge segments</div>
          </div>

          <div className="control-group">
            <label>Contrast Boost:</label>
            <div className="contrast-buttons">
              {['low', 'medium', 'high'].map(level => (
                <button
                  key={level}
                  className={`contrast-btn ${wallDetectionState.contrastBoost === level ? 'active' : ''}`}
                  onClick={() => handleContrastChange(level)}
                  disabled={wallDetectionState.isProcessing}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Detection Actions */}
        <div className="detection-actions">
          <button
            className="detect-btn primary"
            onClick={handleDetect}
            disabled={!wallDetectionState.opencvReady || wallDetectionState.isProcessing}
          >
            {wallDetectionState.isProcessing ? (
              <>⏳ Detecting...</>
            ) : (
              <>▶ Detect Walls</>
            )}
          </button>

          <button
            className="preview-btn"
            onClick={handleShowEdgePreview}
            disabled={!wallDetectionState.opencvReady || wallDetectionState.isProcessing}
          >
            👁️ Preview Edges
          </button>
        </div>

        {/* Results */}
        {wallCounts.total > 0 && (
          <div className="detection-results">
            <div className="results-header">
              <h4>Detected: {wallCounts.total} walls</h4>
            </div>

            <div className="status-counts">
              <span className="count pending">⏸ Pending: {wallCounts.pending}</span>
              <span className="count accepted">✓ Accepted: {wallCounts.accepted}</span>
              <span className="count rejected">✗ Rejected: {wallCounts.rejected}</span>
            </div>

            <div className="results-hint">
              Click on walls in the map to toggle their status
            </div>

            <div className="bulk-actions">
              <button className="action-btn accept" onClick={handleAcceptAll}>
                ✓ Accept All
              </button>
              <button className="action-btn reject" onClick={handleRejectAll}>
                ✗ Reject All
              </button>
              <button className="action-btn clear" onClick={handleClear}>
                🗑️ Clear
              </button>
            </div>

            {wallCounts.accepted > 0 && (
              <button className="confirm-btn" onClick={handleConfirm}>
                ✔️ Confirm {wallCounts.accepted} Walls
              </button>
            )}
          </div>
        )}

        {/* Edge Preview Modal */}
        {wallDetectionState.showEdgePreview && wallDetectionState.edgePreviewUrl && (
          <div className="edge-preview-modal" onClick={() => dispatch({ type: 'TOGGLE_EDGE_PREVIEW' })}>
            <div className="preview-content">
              <h4>Edge Detection Preview</h4>
              <img src={wallDetectionState.edgePreviewUrl} alt="Edge detection preview" />
              <p>Click anywhere to close</p>
            </div>
          </div>
        )}
      </div>
    </Draggable>
  );
};

export default WallDetectionPanel;
