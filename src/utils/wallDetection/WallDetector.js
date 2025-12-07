/**
 * WallDetector - OpenCV.js based wall detection for battlemaps
 * Uses Canny edge detection + Hough line transform
 * Optimized for dungeon maps and buildings
 */

// OpenCV.js is loaded via script tag and available as window.cv
let cvReady = false;
let cvLoadPromise = null;

/**
 * Load OpenCV.js from CDN if not already loaded
 * @returns {Promise<void>}
 */
export const loadOpenCV = () => {
  if (cvReady && window.cv) {
    return Promise.resolve();
  }

  if (cvLoadPromise) {
    return cvLoadPromise;
  }

  cvLoadPromise = new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.cv && window.cv.Mat) {
      cvReady = true;
      resolve();
      return;
    }

    // Create script element
    const script = document.createElement('script');
    script.src = 'https://docs.opencv.org/4.8.0/opencv.js';
    script.async = true;

    script.onload = () => {
      // OpenCV.js has a ready callback
      if (window.cv && window.cv.onRuntimeInitialized) {
        window.cv.onRuntimeInitialized = () => {
          cvReady = true;
          console.log('[WallDetector] OpenCV.js loaded and ready');
          resolve();
        };
      } else {
        // Poll for cv to be ready
        const checkReady = setInterval(() => {
          if (window.cv && window.cv.Mat) {
            clearInterval(checkReady);
            cvReady = true;
            console.log('[WallDetector] OpenCV.js loaded and ready');
            resolve();
          }
        }, 100);

        // Timeout after 30 seconds
        setTimeout(() => {
          clearInterval(checkReady);
          if (!cvReady) {
            reject(new Error('OpenCV.js failed to initialize within 30 seconds'));
          }
        }, 30000);
      }
    };

    script.onerror = () => {
      reject(new Error('Failed to load OpenCV.js from CDN'));
    };

    document.head.appendChild(script);
  });

  return cvLoadPromise;
};

/**
 * Check if OpenCV is ready
 * @returns {boolean}
 */
export const isOpenCVReady = () => {
  return cvReady && window.cv && window.cv.Mat;
};

/**
 * Generate unique wall ID
 * @returns {string}
 */
const generateWallId = () => {
  return `detected-wall-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Calculate auto-threshold for Canny based on image statistics
 * @param {cv.Mat} gray - Grayscale image
 * @param {number} sensitivity - Sensitivity percentage (0-100)
 * @returns {{ low: number, high: number }}
 */
const calculateCannyThresholds = (gray, sensitivity) => {
  const cv = window.cv;
  
  // Calculate median pixel value using OpenCV.js MatVector API
  const hist = new cv.Mat();
  const srcVec = new cv.MatVector();
  srcVec.push_back(gray);
  const mask = new cv.Mat();
  const histSize = [256];
  const ranges = [0, 256];
  const channels = [0];
  
  cv.calcHist(srcVec, channels, mask, hist, histSize, ranges);
  
  // Find median
  const totalPixels = gray.rows * gray.cols;
  let cumulative = 0;
  let median = 128;
  
  for (let i = 0; i < 256; i++) {
    cumulative += hist.data32F[i];
    if (cumulative >= totalPixels / 2) {
      median = i;
      break;
    }
  }
  
  // Clean up
  hist.delete();
  srcVec.delete();
  mask.delete();
  
  // Calculate thresholds based on sensitivity
  // Lower sensitivity = higher thresholds = fewer edges
  // Higher sensitivity = lower thresholds = more edges
  const sigma = 1.0 - (sensitivity / 100) * 0.67; // Range: 0.33 to 1.0
  
  const low = Math.max(0, Math.floor((1.0 - sigma) * median));
  const high = Math.min(255, Math.floor((1.0 + sigma) * median));
  
  return { low, high };
};

/**
 * Apply contrast enhancement
 * @param {cv.Mat} src - Source image
 * @param {string} level - 'low' | 'medium' | 'high'
 * @returns {cv.Mat}
 */
const applyContrastBoost = (src, level) => {
  const cv = window.cv;
  const dst = new cv.Mat();
  
  let alpha, beta;
  switch (level) {
    case 'low':
      alpha = 1.2;
      beta = 10;
      break;
    case 'high':
      alpha = 1.8;
      beta = 30;
      break;
    case 'medium':
    default:
      alpha = 1.5;
      beta = 20;
      break;
  }
  
  src.convertTo(dst, -1, alpha, beta);
  return dst;
};

/**
 * Merge collinear line segments
 * @param {Array} lines - Array of line objects { x1, y1, x2, y2 }
 * @param {number} angleThreshold - Max angle difference in degrees
 * @param {number} distanceThreshold - Max distance between endpoints
 * @returns {Array}
 */
const mergeCollinearLines = (lines, angleThreshold = 5, distanceThreshold = 20) => {
  if (lines.length === 0) return [];
  
  const merged = [...lines];
  let changed = true;
  
  while (changed) {
    changed = false;
    
    for (let i = 0; i < merged.length; i++) {
      for (let j = i + 1; j < merged.length; j++) {
        const line1 = merged[i];
        const line2 = merged[j];
        
        // Calculate angles
        const angle1 = Math.atan2(line1.y2 - line1.y1, line1.x2 - line1.x1) * 180 / Math.PI;
        const angle2 = Math.atan2(line2.y2 - line2.y1, line2.x2 - line2.x1) * 180 / Math.PI;
        
        // Normalize angles to 0-180 range
        const normAngle1 = ((angle1 % 180) + 180) % 180;
        const normAngle2 = ((angle2 % 180) + 180) % 180;
        
        const angleDiff = Math.abs(normAngle1 - normAngle2);
        
        if (angleDiff > angleThreshold && angleDiff < 180 - angleThreshold) continue;
        
        // Check if endpoints are close
        const endpoints1 = [[line1.x1, line1.y1], [line1.x2, line1.y2]];
        const endpoints2 = [[line2.x1, line2.y1], [line2.x2, line2.y2]];
        
        let minDist = Infinity;
        let closestPair = null;
        
        for (const [i1, ep1] of endpoints1.entries()) {
          for (const [i2, ep2] of endpoints2.entries()) {
            const dist = Math.sqrt(Math.pow(ep1[0] - ep2[0], 2) + Math.pow(ep1[1] - ep2[1], 2));
            if (dist < minDist) {
              minDist = dist;
              closestPair = { i1, i2 };
            }
          }
        }
        
        if (minDist < distanceThreshold) {
          // Merge lines - extend to furthest endpoints
          const allX = [line1.x1, line1.x2, line2.x1, line2.x2];
          const allY = [line1.y1, line1.y2, line2.y1, line2.y2];
          
          // Find the two points that are furthest apart
          let maxDist = 0;
          let furthestPair = [0, 1];
          
          for (let a = 0; a < 4; a++) {
            for (let b = a + 1; b < 4; b++) {
              const dist = Math.sqrt(Math.pow(allX[a] - allX[b], 2) + Math.pow(allY[a] - allY[b], 2));
              if (dist > maxDist) {
                maxDist = dist;
                furthestPair = [a, b];
              }
            }
          }
          
          merged[i] = {
            x1: allX[furthestPair[0]],
            y1: allY[furthestPair[0]],
            x2: allX[furthestPair[1]],
            y2: allY[furthestPair[1]]
          };
          
          merged.splice(j, 1);
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
  }
  
  return merged;
};

/**
 * Remove duplicate/overlapping lines
 * @param {Array} lines - Array of line objects
 * @param {number} threshold - Distance threshold for considering lines as duplicates
 * @returns {Array}
 */
const removeDuplicateLines = (lines, threshold = 10) => {
  const unique = [];
  
  for (const line of lines) {
    let isDuplicate = false;
    
    for (const existing of unique) {
      // Check if both endpoints are close
      const dist1 = Math.sqrt(
        Math.pow(line.x1 - existing.x1, 2) + Math.pow(line.y1 - existing.y1, 2)
      );
      const dist2 = Math.sqrt(
        Math.pow(line.x2 - existing.x2, 2) + Math.pow(line.y2 - existing.y2, 2)
      );
      
      // Also check reversed endpoints
      const dist3 = Math.sqrt(
        Math.pow(line.x1 - existing.x2, 2) + Math.pow(line.y1 - existing.y2, 2)
      );
      const dist4 = Math.sqrt(
        Math.pow(line.x2 - existing.x1, 2) + Math.pow(line.y2 - existing.y1, 2)
      );
      
      if ((dist1 < threshold && dist2 < threshold) || (dist3 < threshold && dist4 < threshold)) {
        isDuplicate = true;
        break;
      }
    }
    
    if (!isDuplicate) {
      unique.push(line);
    }
  }
  
  return unique;
};

/**
 * Convert video element to canvas for OpenCV processing
 * @param {HTMLVideoElement} video - Video element
 * @returns {HTMLCanvasElement}
 */
const videoToCanvas = (video) => {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || video.width;
  canvas.height = video.videoHeight || video.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
};

/**
 * Prepare image source for OpenCV - handles video elements
 * @param {HTMLImageElement|HTMLCanvasElement|HTMLVideoElement} imageSource - Image source
 * @returns {HTMLCanvasElement|HTMLImageElement}
 */
const prepareImageSource = (imageSource) => {
  // If it's a video element, draw frame to canvas
  if (imageSource instanceof HTMLVideoElement) {
    console.log('[WallDetector] Converting video to canvas...');
    return videoToCanvas(imageSource);
  }
  // If it's already a canvas or image, return as-is
  return imageSource;
};

/**
 * Main wall detection function
 * @param {HTMLImageElement|HTMLCanvasElement|HTMLVideoElement} imageSource - Image source
 * @param {Object} options - Detection options
 * @returns {Promise<Array>} - Array of detected walls in Foundry VTT format
 */
export const detectWalls = async (imageSource, options = {}) => {
  const {
    sensitivity = 60,        // 0-100, higher = more sensitive (more walls)
    minLineLength = 50,      // Minimum line length in pixels
    lineGap = 15,            // Maximum gap between line segments to merge
    contrastBoost = 'medium', // 'low' | 'medium' | 'high'
    wallType = 'movement'    // Default wall type for detected walls
  } = options;

  // Ensure OpenCV is loaded
  await loadOpenCV();
  
  if (!isOpenCVReady()) {
    throw new Error('OpenCV.js is not ready');
  }

  const cv = window.cv;
  const startTime = performance.now();
  
  console.log('[WallDetector] Starting detection with options:', options);

  // Prepare image source (convert video to canvas if needed)
  const preparedSource = prepareImageSource(imageSource);
  console.log('[WallDetector] Image source prepared:', preparedSource.tagName, preparedSource.width, 'x', preparedSource.height);

  // Read image
  const src = cv.imread(preparedSource);
  
  // Convert to grayscale
  const gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  
  // Apply contrast enhancement
  const enhanced = applyContrastBoost(gray, contrastBoost);
  
  // Apply Gaussian blur to reduce noise
  const blurred = new cv.Mat();
  cv.GaussianBlur(enhanced, blurred, new cv.Size(5, 5), 0);
  
  // Calculate auto thresholds based on sensitivity
  const { low, high } = calculateCannyThresholds(blurred, sensitivity);
  console.log(`[WallDetector] Canny thresholds: low=${low}, high=${high}`);
  
  // Apply Canny edge detection
  const edges = new cv.Mat();
  cv.Canny(blurred, edges, low, high);
  
  // Optional: Dilate edges to close small gaps
  const dilated = new cv.Mat();
  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(2, 2));
  cv.dilate(edges, dilated, kernel);
  
  // Hough Line Transform (Probabilistic)
  const lines = new cv.Mat();
  cv.HoughLinesP(
    dilated,
    lines,
    1,                          // rho (distance resolution)
    Math.PI / 180,              // theta (angle resolution)
    Math.floor(50 + (100 - sensitivity) * 0.5), // threshold (votes)
    minLineLength,              // minLineLength
    lineGap                     // maxLineGap
  );
  
  console.log(`[WallDetector] HoughLinesP found ${lines.rows} raw lines`);
  
  // Convert to array of line objects
  let detectedLines = [];
  for (let i = 0; i < lines.rows; i++) {
    const x1 = lines.data32S[i * 4];
    const y1 = lines.data32S[i * 4 + 1];
    const x2 = lines.data32S[i * 4 + 2];
    const y2 = lines.data32S[i * 4 + 3];
    
    detectedLines.push({ x1, y1, x2, y2 });
  }
  
  // Post-processing: merge collinear segments
  detectedLines = mergeCollinearLines(detectedLines, 5, lineGap);
  console.log(`[WallDetector] After merging: ${detectedLines.length} lines`);
  
  // Remove duplicates
  detectedLines = removeDuplicateLines(detectedLines, 10);
  console.log(`[WallDetector] After deduplication: ${detectedLines.length} lines`);
  
  // Filter out very short lines (may have been created during merge)
  detectedLines = detectedLines.filter(line => {
    const length = Math.sqrt(
      Math.pow(line.x2 - line.x1, 2) + Math.pow(line.y2 - line.y1, 2)
    );
    return length >= minLineLength * 0.5; // Allow slightly shorter merged lines
  });
  
  console.log(`[WallDetector] After length filter: ${detectedLines.length} lines`);
  
  // Convert to Foundry VTT wall format
  const walls = detectedLines.map(line => {
    const wallId = generateWallId();
    
    // Set wall properties based on wallType
    let wallProps = {
      door: 0,
      ds: 0,
      sight: 0,
      move: 0,
      sound: 0,
      light: 0
    };
    
    switch (wallType) {
      case 'sight':
        wallProps.sight = 20;
        wallProps.light = 20;
        break;
      case 'door':
        wallProps.door = 1;
        wallProps.sight = 20;
        wallProps.move = 20;
        wallProps.light = 20;
        break;
      case 'movement':
      default:
        wallProps.move = 20;
        break;
    }
    
    return {
      _id: wallId,
      c: [line.x1, line.y1, line.x2, line.y2],
      ...wallProps
    };
  });
  
  // Clean up OpenCV matrices
  src.delete();
  gray.delete();
  enhanced.delete();
  blurred.delete();
  edges.delete();
  dilated.delete();
  kernel.delete();
  lines.delete();
  
  const endTime = performance.now();
  console.log(`[WallDetector] Detection complete in ${(endTime - startTime).toFixed(0)}ms, found ${walls.length} walls`);
  
  return walls;
};

/**
 * Get edge detection preview image for debugging
 * @param {HTMLImageElement|HTMLCanvasElement} imageSource - Image source
 * @param {Object} options - Detection options
 * @returns {Promise<string>} - Base64 data URL of edge image
 */
export const getEdgePreview = async (imageSource, options = {}) => {
  const {
    sensitivity = 60,
    contrastBoost = 'medium'
  } = options;

  await loadOpenCV();
  
  if (!isOpenCVReady()) {
    throw new Error('OpenCV.js is not ready');
  }

  const cv = window.cv;
  
  // Prepare image source (convert video to canvas if needed)
  const preparedSource = prepareImageSource(imageSource);
  
  const src = cv.imread(preparedSource);
  const gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  
  const enhanced = applyContrastBoost(gray, contrastBoost);
  
  const blurred = new cv.Mat();
  cv.GaussianBlur(enhanced, blurred, new cv.Size(5, 5), 0);
  
  const { low, high } = calculateCannyThresholds(blurred, sensitivity);
  
  const edges = new cv.Mat();
  cv.Canny(blurred, edges, low, high);
  
  // Convert edges to canvas
  const canvas = document.createElement('canvas');
  cv.imshow(canvas, edges);
  const dataUrl = canvas.toDataURL('image/png');
  
  // Clean up
  src.delete();
  gray.delete();
  enhanced.delete();
  blurred.delete();
  edges.delete();
  
  return dataUrl;
};

export default {
  loadOpenCV,
  isOpenCVReady,
  detectWalls,
  getEdgePreview
};
