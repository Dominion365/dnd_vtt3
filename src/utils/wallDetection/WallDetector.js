/**
 * WallDetector - OpenCV.js based wall detection for battlemaps
 * Uses Canny edge detection + Hough line transform.
 * The roofless workflow additionally pairs wall edges into wall centerlines
 * and turns doorway-sized gaps into door walls.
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
const generateWallId = (prefix = 'detected-wall') => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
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

const lineLength = (line) => Math.hypot(line.x2 - line.x1, line.y2 - line.y1);

const normalizeAngle = (angle) => {
  const normalized = ((angle % 180) + 180) % 180;
  return normalized >= 180 ? normalized - 180 : normalized;
};

const getLineBasis = (line) => {
  const dx = line.x2 - line.x1;
  const dy = line.y2 - line.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const angle = normalizeAngle(Math.atan2(dy, dx) * 180 / Math.PI);

  return { ux, uy, nx, ny, angle, len };
};

const projectPoint = (x, y, ux, uy) => x * ux + y * uy;
const normalOffset = (x, y, nx, ny) => x * nx + y * ny;

const angleDelta = (a, b) => {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, 180 - diff);
};

const pointFromProjection = (axisValue, offsetValue, ux, uy, nx, ny) => ({
  x: axisValue * ux + offsetValue * nx,
  y: axisValue * uy + offsetValue * ny
});

const makeLineFromProjection = (start, end, offset, basis) => {
  const p1 = pointFromProjection(start, offset, basis.ux, basis.uy, basis.nx, basis.ny);
  const p2 = pointFromProjection(end, offset, basis.ux, basis.uy, basis.nx, basis.ny);
  return {
    x1: p1.x,
    y1: p1.y,
    x2: p2.x,
    y2: p2.y,
    confidence: 0.75
  };
};

const getProjectedSegment = (line, basis) => {
  const a = projectPoint(line.x1, line.y1, basis.ux, basis.uy);
  const b = projectPoint(line.x2, line.y2, basis.ux, basis.uy);
  return {
    start: Math.min(a, b),
    end: Math.max(a, b),
    offset: (normalOffset(line.x1, line.y1, basis.nx, basis.ny) + normalOffset(line.x2, line.y2, basis.nx, basis.ny)) / 2
  };
};

/**
 * Pair opposite wall edges into one centerline. Most roofless map art draws
 * thick walls with two strong edges; sight walls belong in the middle.
 */
const pairWallEdgesToCenterlines = (lines, options = {}) => {
  const {
    angleThreshold = 6,
    minWallThickness = 6,
    maxWallThickness = 72,
    minOverlap = 20
  } = options;

  const sorted = [...lines].sort((a, b) => lineLength(b) - lineLength(a));
  const used = new Set();
  const centerlines = [];

  for (let i = 0; i < sorted.length; i++) {
    if (used.has(i)) continue;

    const line = sorted[i];
    const basis = getLineBasis(line);
    const seg = getProjectedSegment(line, basis);
    let best = null;

    for (let j = i + 1; j < sorted.length; j++) {
      if (used.has(j)) continue;

      const candidate = sorted[j];
      const candidateBasis = getLineBasis(candidate);
      if (angleDelta(basis.angle, candidateBasis.angle) > angleThreshold) continue;

      const candidateSeg = getProjectedSegment(candidate, basis);
      const thickness = Math.abs(candidateSeg.offset - seg.offset);
      if (thickness < minWallThickness || thickness > maxWallThickness) continue;

      const overlapStart = Math.max(seg.start, candidateSeg.start);
      const overlapEnd = Math.min(seg.end, candidateSeg.end);
      const overlap = overlapEnd - overlapStart;
      if (overlap < minOverlap) continue;

      const score = overlap - Math.abs((minWallThickness + maxWallThickness) / 2 - thickness) * 0.2;
      if (!best || score > best.score) {
        best = { index: j, candidateSeg, overlapStart, overlapEnd, score };
      }
    }

    if (best) {
      used.add(i);
      used.add(best.index);
      const centerOffset = (seg.offset + best.candidateSeg.offset) / 2;
      centerlines.push({
        ...makeLineFromProjection(best.overlapStart, best.overlapEnd, centerOffset, basis),
        source: 'paired-wall-edges',
        wallThickness: Math.abs(best.candidateSeg.offset - seg.offset),
        confidence: 0.9
      });
    } else {
      used.add(i);
      centerlines.push({
        ...line,
        source: 'single-edge',
        confidence: 0.55
      });
    }
  }

  return centerlines;
};

const lineClusterKey = (line, angleBucketSize, offsetBucketSize) => {
  const basis = getLineBasis(line);
  const seg = getProjectedSegment(line, basis);
  const angleBucket = Math.round(basis.angle / angleBucketSize);
  const offsetBucket = Math.round(seg.offset / offsetBucketSize);
  return `${angleBucket}:${offsetBucket}`;
};

const snapCenterlineGapsIntoDoors = (lines, options = {}) => {
  const {
    minDoorGap = 24,
    maxDoorGap = 150,
    angleBucketSize = 8,
    offsetBucketSize = 24,
    minSegmentForDoor = 35
  } = options;

  const groups = new Map();
  for (const line of lines) {
    if (lineLength(line) < minSegmentForDoor) continue;

    const key = lineClusterKey(line, angleBucketSize, offsetBucketSize);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(line);
  }

  const doorLines = [];

  groups.forEach(group => {
    if (group.length < 2) return;

    const referenceBasis = getLineBasis(group[0]);
    const projected = group
      .map(line => ({ line, seg: getProjectedSegment(line, referenceBasis) }))
      .sort((a, b) => a.seg.start - b.seg.start);

    for (let i = 0; i < projected.length - 1; i++) {
      const current = projected[i];
      const next = projected[i + 1];
      const gap = next.seg.start - current.seg.end;

      if (gap >= minDoorGap && gap <= maxDoorGap) {
        const offset = (current.seg.offset + next.seg.offset) / 2;
        doorLines.push({
          ...makeLineFromProjection(current.seg.end, next.seg.start, offset, referenceBasis),
          source: 'door-gap',
          confidence: 0.65,
          gap
        });
      }
    }
  });

  return removeDuplicateLines(doorLines, Math.max(8, minDoorGap * 0.35));
};

const createWallProps = (wallType) => {
  const wallProps = {
    door: 0,
    ds: 0,
    sight: 0,
    move: 0,
    sound: 0,
    light: 0,
    dir: 0
  };

  switch (wallType) {
    case 'sight':
      wallProps.sight = 20;
      wallProps.light = 20;
      break;
    case 'door':
      wallProps.door = 1;
      wallProps.ds = 0;
      wallProps.sight = 20;
      wallProps.move = 20;
      wallProps.sound = 20;
      wallProps.light = 20;
      break;
    case 'movement':
    default:
      wallProps.move = 20;
      break;
  }

  return wallProps;
};

const linesToWalls = (lines, wallType, idPrefix = 'detected-wall') => {
  return lines.map(line => ({
    _id: generateWallId(idPrefix),
    c: [
      Math.round(line.x1),
      Math.round(line.y1),
      Math.round(line.x2),
      Math.round(line.y2)
    ],
    ...createWallProps(wallType),
    detectionSource: line.source || 'hough-line',
    detectionConfidence: line.confidence
  }));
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
  const walls = linesToWalls(detectedLines, wallType, 'detected-wall');
  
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
 * Roofless battlemap detector.
 * Produces sight walls along the middle of thick walls and door walls across
 * doorway-sized gaps. It uses the same detected-wall review flow as the basic
 * detector, but the defaults are tuned for roof-off building interiors.
 *
 * @param {HTMLImageElement|HTMLCanvasElement|HTMLVideoElement} imageSource
 * @param {Object} options
 * @returns {Promise<{ walls: Array, metadata: Object }>}
 */
export const detectRooflessBattlemapWalls = async (imageSource, options = {}) => {
  const {
    sensitivity = 72,
    minLineLength = 42,
    lineGap = 12,
    contrastBoost = 'medium',
    wallThicknessMin = 6,
    wallThicknessMax = 72,
    minDoorGap = 24,
    maxDoorGap = 150,
    includeDoorCandidates = true
  } = options;

  await loadOpenCV();

  if (!isOpenCVReady()) {
    throw new Error('OpenCV.js is not ready');
  }

  const cv = window.cv;
  const startTime = performance.now();
  const preparedSource = prepareImageSource(imageSource);

  console.log('[WallDetector] Starting roofless detection with options:', options);

  const src = cv.imread(preparedSource);
  const gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

  const enhanced = applyContrastBoost(gray, contrastBoost);
  const blurred = new cv.Mat();
  cv.GaussianBlur(enhanced, blurred, new cv.Size(5, 5), 0);

  const { low, high } = calculateCannyThresholds(blurred, sensitivity);

  const edges = new cv.Mat();
  cv.Canny(blurred, edges, low, high);

  const dilated = new cv.Mat();
  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(2, 2));
  cv.dilate(edges, dilated, kernel);

  const lines = new cv.Mat();
  cv.HoughLinesP(
    dilated,
    lines,
    1,
    Math.PI / 180,
    Math.floor(42 + (100 - sensitivity) * 0.45),
    minLineLength,
    lineGap
  );

  let detectedLines = [];
  for (let i = 0; i < lines.rows; i++) {
    detectedLines.push({
      x1: lines.data32S[i * 4],
      y1: lines.data32S[i * 4 + 1],
      x2: lines.data32S[i * 4 + 2],
      y2: lines.data32S[i * 4 + 3]
    });
  }

  const rawLineCount = detectedLines.length;
  detectedLines = mergeCollinearLines(detectedLines, 5, lineGap);
  detectedLines = removeDuplicateLines(detectedLines, 10);
  detectedLines = detectedLines.filter(line => lineLength(line) >= minLineLength * 0.5);

  const centerlines = pairWallEdgesToCenterlines(detectedLines, {
    maxWallThickness: wallThicknessMax,
    minWallThickness: wallThicknessMin,
    minOverlap: Math.max(18, minLineLength * 0.45)
  })
    .filter(line => lineLength(line) >= minLineLength * 0.45);

  const doorLines = includeDoorCandidates
    ? snapCenterlineGapsIntoDoors(centerlines, { minDoorGap, maxDoorGap })
    : [];

  const sightWalls = linesToWalls(centerlines, 'sight', 'roofless-sight-wall');
  const doorWalls = linesToWalls(doorLines, 'door', 'roofless-door-wall');
  const walls = [...sightWalls, ...doorWalls];

  src.delete();
  gray.delete();
  enhanced.delete();
  blurred.delete();
  edges.delete();
  dilated.delete();
  kernel.delete();
  lines.delete();

  const endTime = performance.now();
  const metadata = {
    mode: 'roofless',
    rawLineCount,
    mergedLineCount: detectedLines.length,
    sightWallCount: sightWalls.length,
    doorWallCount: doorWalls.length,
    durationMs: Math.round(endTime - startTime)
  };

  console.log('[WallDetector] Roofless detection complete:', metadata);

  return { walls, metadata };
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
  detectRooflessBattlemapWalls,
  getEdgePreview
};
