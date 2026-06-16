import React, { useEffect, useRef, useState, useCallback } from 'react';
import { getTokenCrop, setTokenCrop, clearTokenCrop } from '../../utils/tokenCropStorage';
import './TokenCropModal.css';

const DEFAULT_CROP = { x: 0.1, y: 0.1, size: 0.8 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const TokenCropModal = ({ sourceImage, characterName, onClose, onSaved }) => {
  const imgRef = useRef(null);
  const overlayRef = useRef(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState(() => getTokenCrop(sourceImage) || DEFAULT_CROP);
  const [drag, setDrag] = useState(null);

  useEffect(() => {
    setCrop(getTokenCrop(sourceImage) || DEFAULT_CROP);
  }, [sourceImage]);

  const onImageLoad = () => {
    if (!imgRef.current) return;
    setImgSize({
      w: imgRef.current.clientWidth,
      h: imgRef.current.clientHeight
    });
    setImgLoaded(true);
  };

  // Crop stored in normalized coords (0-1) of image; size is fraction of min(imgW, imgH).
  // Convert to pixel rect relative to the image element.
  const minDim = Math.min(imgSize.w, imgSize.h) || 1;
  const rectPx = {
    left: crop.x * imgSize.w,
    top: crop.y * imgSize.h,
    size: crop.size * minDim
  };

  const onMouseDown = (e, mode) => {
    e.preventDefault();
    e.stopPropagation();
    setDrag({
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCrop: crop
    });
  };

  const onMouseMove = useCallback(
    (e) => {
      if (!drag || !imgSize.w || !imgSize.h) return;
      const dx = (e.clientX - drag.startClientX) / imgSize.w;
      const dy = (e.clientY - drag.startClientY) / imgSize.h;
      if (drag.mode === 'move') {
        const sizeInX = drag.startCrop.size * (minDim / imgSize.w);
        const sizeInY = drag.startCrop.size * (minDim / imgSize.h);
        setCrop({
          ...drag.startCrop,
          x: clamp(drag.startCrop.x + dx, 0, 1 - sizeInX),
          y: clamp(drag.startCrop.y + dy, 0, 1 - sizeInY)
        });
      } else if (drag.mode === 'resize') {
        // Resize from bottom-right corner; use largest axis delta, normalized to min dim.
        const sizeDelta = Math.max(dx * (imgSize.w / minDim), dy * (imgSize.h / minDim));
        const sizeInX = (drag.startCrop.size + sizeDelta) * (minDim / imgSize.w);
        const sizeInY = (drag.startCrop.size + sizeDelta) * (minDim / imgSize.h);
        const maxSize = Math.min(1 - drag.startCrop.x, sizeInX, 1 - drag.startCrop.y, sizeInY);
        const maxInMinDim = maxSize / Math.min(minDim / imgSize.w, minDim / imgSize.h);
        const nextSize = clamp(drag.startCrop.size + sizeDelta, 0.05, maxInMinDim);
        setCrop({ ...drag.startCrop, size: nextSize });
      }
    },
    [drag, imgSize, minDim]
  );

  const onMouseUp = useCallback(() => setDrag(null), []);

  useEffect(() => {
    if (!drag) return undefined;
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [drag, onMouseMove, onMouseUp]);

  const handleSave = () => {
    setTokenCrop(sourceImage, crop);
    if (onSaved) onSaved(crop);
    onClose();
  };

  const handleReset = () => {
    clearTokenCrop(sourceImage);
    if (onSaved) onSaved(null);
    onClose();
  };

  return (
    <div className="token-crop-modal-backdrop" onClick={onClose}>
      <div className="token-crop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="token-crop-modal-header">
          <h3>Select Token Area — {characterName}</h3>
          <button className="token-crop-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="token-crop-modal-body">
          <div className="token-crop-image-wrapper" ref={overlayRef}>
            <img
              ref={imgRef}
              src={sourceImage}
              alt={characterName}
              onLoad={onImageLoad}
              draggable={false}
              className="token-crop-image"
            />
            {imgLoaded && (
              <>
                <div
                  className="token-crop-shade"
                  style={{
                    clipPath: `polygon(
                      0% 0%, 0% 100%, ${rectPx.left}px 100%,
                      ${rectPx.left}px ${rectPx.top}px,
                      ${rectPx.left + rectPx.size}px ${rectPx.top}px,
                      ${rectPx.left + rectPx.size}px ${rectPx.top + rectPx.size}px,
                      ${rectPx.left}px ${rectPx.top + rectPx.size}px,
                      ${rectPx.left}px 100%, 100% 100%, 100% 0%
                    )`
                  }}
                />
                <div
                  className="token-crop-rect"
                  style={{
                    left: rectPx.left,
                    top: rectPx.top,
                    width: rectPx.size,
                    height: rectPx.size
                  }}
                  onMouseDown={(e) => onMouseDown(e, 'move')}
                >
                  <div
                    className="token-crop-handle"
                    onMouseDown={(e) => onMouseDown(e, 'resize')}
                  />
                </div>
              </>
            )}
          </div>
          <div className="token-crop-preview-col">
            <div className="token-crop-preview-label">Token preview</div>
            <div
              className="token-crop-preview"
              style={{
                backgroundImage: `url(${sourceImage})`,
                backgroundSize: `${100 / crop.size}% auto`,
                backgroundPosition: `${(crop.x / (1 - crop.size)) * 100 || 0}% ${(crop.y / (1 - crop.size)) * 100 || 0}%`
              }}
            />
            <div className="token-crop-hint">
              Drag the square to move. Drag the corner handle to resize.
            </div>
          </div>
        </div>
        <div className="token-crop-modal-footer">
          <button className="token-crop-btn token-crop-btn-reset" onClick={handleReset}>
            Reset
          </button>
          <div style={{ flex: 1 }} />
          <button className="token-crop-btn" onClick={onClose}>Cancel</button>
          <button className="token-crop-btn token-crop-btn-primary" onClick={handleSave}>
            Save Token Crop
          </button>
        </div>
      </div>
    </div>
  );
};

export default TokenCropModal;
