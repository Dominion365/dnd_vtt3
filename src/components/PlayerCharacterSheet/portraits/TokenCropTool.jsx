/**
 * TokenCropTool.jsx
 * Canvas-based circular crop tool for creating token images from hero portraits
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';

const TokenCropTool = ({
  sourceImage,
  onCropComplete,
  tokenSize = 512,
  className = ''
}) => {
  const canvasRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [cropCircle, setCropCircle] = useState({
    x: tokenSize / 2,
    y: tokenSize / 2,
    radius: tokenSize / 3
  });
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);

  // Initialize canvas and load image
  useEffect(() => {
    if (!sourceImage || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Set canvas size
    canvas.width = tokenSize;
    canvas.height = tokenSize;

    // Load and draw image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImageLoaded(true);
      
      // Calculate scale to fit image within canvas
      const scaleX = tokenSize / img.width;
      const scaleY = tokenSize / img.height;
      const initialScale = Math.min(scaleX, scaleY) * 0.9; // 90% to allow some room
      setScale(initialScale);
      
      // Center the image
      const scaledWidth = img.width * initialScale;
      const scaledHeight = img.height * initialScale;
      setOffset({
        x: (tokenSize - scaledWidth) / 2,
        y: (tokenSize - scaledHeight) / 2
      });

      draw(ctx, img);
    };
    img.onerror = () => {
      console.error('Failed to load image for cropping');
    };
    img.src = sourceImage;
  }, [sourceImage, tokenSize]);

  const draw = useCallback((ctx, img) => {
    if (!img) return;

    // Clear canvas
    ctx.clearRect(0, 0, tokenSize, tokenSize);

    // Draw image with scale and offset
    const scaledWidth = img.width * scale;
    const scaledHeight = img.height * scale;
    ctx.drawImage(
      img,
      offset.x,
      offset.y,
      scaledWidth,
      scaledHeight
    );

    // Draw dark overlay outside crop circle
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.rect(0, 0, tokenSize, tokenSize);
    ctx.arc(cropCircle.x, cropCircle.y, cropCircle.radius, 0, Math.PI * 2, true);
    ctx.fill();

    // Draw crop circle outline
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cropCircle.x, cropCircle.y, cropCircle.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Draw resize handle
    const handleX = cropCircle.x + cropCircle.radius;
    const handleY = cropCircle.y;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(handleX, handleY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [tokenSize, scale, offset, cropCircle]);

  // Redraw when any parameters change
  useEffect(() => {
    if (canvasRef.current && imageLoaded) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = sourceImage;
      img.onload = () => {
        draw(ctx, img);
      };
    }
  }, [imageLoaded, sourceImage, draw]);

  const getCanvasCoordinates = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }, []);

  const getDistance = (x1, y1, x2, y2) => {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  };

  const handleMouseDown = useCallback((e) => {
    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    
    // Check if clicking on resize handle
    const handleX = cropCircle.x + cropCircle.radius;
    const handleY = cropCircle.y;
    const handleDist = getDistance(coords.x, coords.y, handleX, handleY);
    
    if (handleDist <= 15) {
      setIsResizing(true);
      return;
    }

    // Check if clicking inside circle
    const centerDist = getDistance(coords.x, coords.y, cropCircle.x, cropCircle.y);
    if (centerDist <= cropCircle.radius) {
      setIsDragging(true);
    }
  }, [getCanvasCoordinates, cropCircle]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging && !isResizing) return;

    const coords = getCanvasCoordinates(e.clientX, e.clientY);

    if (isResizing) {
      // Calculate new radius based on distance from center to mouse
      const newRadius = getDistance(coords.x, coords.y, cropCircle.x, cropCircle.y);
      const clampedRadius = Math.max(50, Math.min(tokenSize / 2 - 10, newRadius));
      setCropCircle(prev => ({ ...prev, radius: clampedRadius }));
    } else if (isDragging) {
      // Move the circle
      const newX = Math.max(cropCircle.radius, Math.min(tokenSize - cropCircle.radius, coords.x));
      const newY = Math.max(cropCircle.radius, Math.min(tokenSize - cropCircle.radius, coords.y));
      setCropCircle(prev => ({ x: newX, y: newY, radius: prev.radius }));
    }
  }, [isDragging, isResizing, getCanvasCoordinates, cropCircle, tokenSize]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
  }, []);

  const generateToken = useCallback(() => {
    if (!canvasRef.current) return null;

    // Create a new canvas for the token
    const tokenCanvas = document.createElement('canvas');
    tokenCanvas.width = tokenSize;
    tokenCanvas.height = tokenSize;
    const tokenCtx = tokenCanvas.getContext('2d');

    // Draw the original image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = sourceImage;
    
    // We need to wait for image to load
    return new Promise((resolve) => {
      img.onload = () => {
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        
        // Draw image
        tokenCtx.drawImage(
          img,
          offset.x,
          offset.y,
          scaledWidth,
          scaledHeight
        );

        // Create circular mask
        tokenCtx.globalCompositeOperation = 'destination-in';
        tokenCtx.beginPath();
        tokenCtx.arc(cropCircle.x, cropCircle.y, cropCircle.radius, 0, Math.PI * 2);
        tokenCtx.fill();

        // Convert to WebM
        const dataUrl = tokenCanvas.toDataURL('image/webm');
        resolve(dataUrl);
      };
    });
  }, [sourceImage, tokenSize, scale, offset, cropCircle]);

  const handleGenerate = useCallback(async () => {
    const tokenDataUrl = await generateToken();
    if (tokenDataUrl && onCropComplete) {
      onCropComplete(tokenDataUrl);
    }
  }, [generateToken, onCropComplete]);

  if (!imageLoaded) {
    return <div className="token-crop-tool loading">Loading image...</div>;
  }

  return (
    <div className={`token-crop-tool ${className}`}>
      <div className="token-crop-canvas-container">
        <canvas
          ref={canvasRef}
          width={tokenSize}
          height={tokenSize}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="token-crop-canvas"
        />
      </div>
      
      <div className="token-crop-controls">
        <div className="token-crop-instructions">
          <p><strong>Instructions:</strong></p>
          <ul>
            <li>Drag inside the circle to move it</li>
            <li>Drag the white dot on the edge to resize</li>
            <li>Position the circle over the character's face</li>
          </ul>
        </div>
        
        <button
          className="token-crop-generate-btn"
          onClick={handleGenerate}
        >
          Generate Token
        </button>
      </div>
    </div>
  );
};

export default TokenCropTool;