import React, { useEffect, useRef } from 'react';
import { Anime4KProcessor, isSourceReady } from './Anime4KProcessor';

const Anime4KCanvas = ({ sourceRef, mode, width, height, onReadyChange, className = '', style }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !mode) return undefined;

    let processor;
    let animationFrame = null;
    let videoFrame = null;
    let videoFrameSource = null;
    let disposed = false;
    let reportedReady = false;
    let reportedError = false;

    onReadyChange?.(false);

    try {
      processor = new Anime4KProcessor(canvas, mode);
    } catch (error) {
      console.error('[Anime4K] Unable to initialize:', error);
      onReadyChange?.(false);
      return undefined;
    }

    const renderFrame = () => {
      if (disposed) return;
      const source = sourceRef?.current;

      if (isSourceReady(source)) {
        try {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const rendered = processor.render(
            source,
            Math.max(1, Math.round(width * dpr)),
            Math.max(1, Math.round(height * dpr))
          );
          if (rendered && !reportedReady) {
            reportedReady = true;
            onReadyChange?.(true);
          }
        } catch (error) {
          if (!reportedError) {
            reportedError = true;
            console.error('[Anime4K] Rendering failed; using the normal map:', error);
          }
          onReadyChange?.(false);
          return;
        }
      }

      if (source instanceof HTMLVideoElement && source.requestVideoFrameCallback) {
        videoFrameSource = source;
        videoFrame = source.requestVideoFrameCallback(renderFrame);
      } else if (source instanceof HTMLVideoElement || !reportedReady) {
        animationFrame = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      disposed = true;
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      if (videoFrame !== null && videoFrameSource?.cancelVideoFrameCallback) {
        videoFrameSource.cancelVideoFrameCallback(videoFrame);
      }
      processor?.dispose();
      onReadyChange?.(false);
    };
  }, [sourceRef, mode, width, height, onReadyChange]);

  return (
    <canvas
      ref={canvasRef}
      className={`${className} anime4k-canvas`.trim()}
      style={{ ...style, pointerEvents: 'none' }}
      aria-hidden="true"
    />
  );
};

export default Anime4KCanvas;
