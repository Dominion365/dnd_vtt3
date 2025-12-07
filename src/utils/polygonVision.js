/**
 * Foundry-style Token Vision Calculation using Raycasting and Polygons
 * Updated to use unified coordinate transformations for consistent grid behavior
 */

import { getLineSegmentIntersection, distanceSquared } from './geometryUtils.js';
import { transformMapToCanvas } from './coordinateTransform.js';

/**
 * Calculate vision polygon using unified coordinate transformations
 * This ensures consistent vision calculations across all grid modes
 */
export function calculateVisionPolygon(origin, radius, wallData, mapDimensions, gridSize, gridOffsetX, gridOffsetY, options = {}) {
  if (!origin || typeof origin.x !== 'number' || typeof origin.y !== 'number' || radius <= 0) {
    console.warn("Invalid origin or radius for vision calculation.", origin, radius);
    return [];
  }
  
  // Check if origin is within map bounds (if map dimensions are provided)
  if (mapDimensions && mapDimensions.width && mapDimensions.height) {
    // Use normalized grid configuration for bounds checking
    let gridCols, gridRows;
    
    if (options.gridConfig?.gridColumns && options.gridConfig?.gridRows) {
      gridCols = options.gridConfig.gridColumns;
      gridRows = options.gridConfig.gridRows;
    } else {
      // Use canvas dimensions as fallback for dynamic grid sizing
      console.warn('calculateVisionPolygon: Missing gridConfig, using canvas-based fallback');
      gridCols = Math.floor(window.innerWidth / gridSize);
      gridRows = Math.floor(window.innerHeight / gridSize);
    }
    
    const canvasGridAreaWidth = gridCols * gridSize;
    const canvasGridAreaHeight = gridRows * gridSize;
    
    // Only perform bounds check if we have valid grid configuration
    // Skip bounds check in Free Grid mode as coordinates may use different scaling
    if (!options.isFreeGrid && (origin.x < 0 || origin.x > canvasGridAreaWidth || origin.y < 0 || origin.y > canvasGridAreaHeight)) {
      console.warn("Vision origin is outside canvas bounds, returning empty polygon.", {
        origin,
        bounds: { width: canvasGridAreaWidth, height: canvasGridAreaHeight },
        gridConfig: { gridCols, gridRows, gridSize },
        mapDimensions
      });
      return [];
    }
  }

  if (!wallData || !Array.isArray(wallData) || !mapDimensions) {
    const circlePoints = [];
    const rays = options.rays || 72;
    const angleStep = (2 * Math.PI) / rays;
    for (let i = 0; i < rays; i++) {
      const angle = i * angleStep;
      circlePoints.push({
        x: origin.x + Math.cos(angle) * radius,
        y: origin.y + Math.sin(angle) * radius,
      });
    }
    return circlePoints;
  }

  const originalGridSize = mapDimensions.gridSize;
  if (originalGridSize <= 0) {
    console.warn("Original map grid size is zero or negative, cannot calculate vision accurately.");
    return [];
  }

  const {
    angle = 360,
    rotation = 0,
    rays = 72
  } = options;

  const sightBlockingWalls = wallData.filter(wall => {
    const isDoor = wall.door === 1 || wall.door === 2;
    const isClosedOrLocked = wall.ds === 0 || wall.ds === 2;
    const blocksSight = wall.sight === 20;

    if (isDoor) {
      return isClosedOrLocked;
    } else {
      return blocksSight;
    }
  });

  // Use unified coordinate transformation for all wall processing
  const isFreeGrid = options.isFreeGrid || false;
  const canvas = options.canvas;
  
  const transformedWalls = sightBlockingWalls.map(wall => {
    if (wall.c && wall.c.length === 4) {
      const [x0, y0, x1, y1] = wall.c;
      
      // Use unified transformation system
      const canvasP1 = transformMapToCanvas(
        x0, y0, mapDimensions, 
        gridSize, gridOffsetX, gridOffsetY, 
        options.gridConfig, 
        isFreeGrid
      );
      const canvasP2 = transformMapToCanvas(
        x1, y1, mapDimensions, 
        gridSize, gridOffsetX, gridOffsetY, 
        options.gridConfig, 
        isFreeGrid
      );

      if (canvasP1 && canvasP2) {
        return { p1: canvasP1, p2: canvasP2 };
      }
    }
    return null;
  }).filter(wall => wall !== null);

  const visionPoints = [];
  const angleRad = angle * (Math.PI / 180);
  const rotationRad = rotation * (Math.PI / 180);
  const startAngle = rotationRad - angleRad / 2;
  const angleStep = angleRad / Math.max(1, rays);

  const angles = new Set();

  for (let i = 0; i < rays; i++) {
    angles.add(startAngle + i * angleStep);
  }

  const potentialVertices = new Map();
  transformedWalls.forEach(wall => {
    const endpoints = [wall.p1, wall.p2];
    endpoints.forEach(endpoint => {
      const dx = endpoint.x - origin.x;
      const dy = endpoint.y - origin.y;
      const angleToEndpoint = Math.atan2(dy, dx);

      if (distanceSquared(origin, endpoint) <= radius * radius) {
        angles.add(angleToEndpoint);
        angles.add(angleToEndpoint - 0.0001);
        angles.add(angleToEndpoint + 0.0001);

        const endpointKey = `${endpoint.x},${endpoint.y}`;
        if (!potentialVertices.has(endpointKey)) {
          let isBlockedToEndpoint = false;
          for (const otherWall of transformedWalls) {
            if (otherWall === wall) continue;

            const intersection = getLineSegmentIntersection(origin, endpoint, otherWall.p1, otherWall.p2);
            if (intersection) {
              const distToEndpoint = distanceSquared(intersection, endpoint);
              if (distToEndpoint > 0.25) {
                isBlockedToEndpoint = true;
                break;
              }
            }
          }
          if (!isBlockedToEndpoint) {
            potentialVertices.set(endpointKey, endpoint);
          }
        }
      }
    });
  });

  const intersectionPoints = [];
  const sortedAngles = Array.from(angles).sort((a, b) => a - b);

  sortedAngles.forEach(currentAngle => {
    const rayDirX = Math.cos(currentAngle);
    const rayDirY = Math.sin(currentAngle);

    const rayEndPoint = {
      x: origin.x + rayDirX * radius,
      y: origin.y + rayDirY * radius
    };
    const raySegment = { p1: origin, p2: rayEndPoint };

    let closestIntersection = rayEndPoint;
    let minDistanceSq = radius * radius;

    transformedWalls.forEach(wall => {
      const intersection = getLineSegmentIntersection(raySegment.p1, raySegment.p2, wall.p1, wall.p2);
      if (intersection) {
        const distSq = distanceSquared(origin, intersection);
        if (distSq < minDistanceSq && distSq > 0.01) {
          minDistanceSq = distSq;
          closestIntersection = intersection;
        }
      }
    });

    intersectionPoints.push({ angle: currentAngle, point: closestIntersection });
  });

  potentialVertices.forEach(vertex => {
    const dx = vertex.x - origin.x;
    const dy = vertex.y - origin.y;
    const angleToVertex = Math.atan2(dy, dx);
    intersectionPoints.push({ angle: angleToVertex, point: vertex });
  });

  intersectionPoints.sort((a, b) => a.angle - b.angle);

  const finalPolygonPoints = [];
  const proximityToleranceSq = 1;

  if (intersectionPoints.length > 0) {
    finalPolygonPoints.push(intersectionPoints[0].point);
    for (let i = 1; i < intersectionPoints.length; i++) {
      const currentPoint = intersectionPoints[i].point;
      const lastPoint = finalPolygonPoints[finalPolygonPoints.length - 1];
      if (distanceSquared(currentPoint, lastPoint) > proximityToleranceSq) {
        finalPolygonPoints.push(currentPoint);
      }
    }
    if (finalPolygonPoints.length > 1 && distanceSquared(finalPolygonPoints[finalPolygonPoints.length - 1], finalPolygonPoints[0]) <= proximityToleranceSq) {
      finalPolygonPoints.pop();
    }
  }

  return finalPolygonPoints;
}