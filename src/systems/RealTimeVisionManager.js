/**
 * Real-Time Vision Manager - smooth, pixel-perfect vision calculations
 * Uses continuous raycasting for instant, non-grid-based fog of war
 * Updated: 2025-11-25
 */

import { getLineSegmentIntersection, distanceSquared } from '../utils/geometryUtils.js';
import { transformMapToCanvas, gridToCanvas } from '../utils/coordinateTransform.js';
import { getVisionRangeGrid } from '../utils/visionUtils.js';

export class RealTimeVisionManager {
  constructor() {
    this.visionPolygons = [];
    this.lastVisionSources = [];
    this.cachedPolygons = new Map(); // Cache polygons per source position
    this.lastWallCount = -1; // Track wall count to detect changes
    this.lastCustomWallCount = -1;
  }

  calculateRealTimeVision(state, forceRecalculate = false) {
    if (!state.settings.fogOfWarEnabled) {
      this.visionPolygons = [];
      return { visionPolygons: this.visionPolygons };
    }

    const visionSources = this.collectVisionSources(state);

    if (visionSources.length === 0) {
      // Fog should conceal the map until a player token provides vision.
      this.visionPolygons = [];
      this.lastVisionSources = [];
      return { visionPolygons: this.visionPolygons };
    }

    // Respect visionUpdateMode for all systems
    const updateMode = state.settings.visionUpdateMode || 'on_drop';

    // Check if walls have changed (added/removed)
    const currentWallCount = (state.mapWalls?.length || 0) + (state.customWalls?.length || 0);
    const wallsChanged = currentWallCount !== this.lastWallCount ||
      (state.customWalls?.length || 0) !== this.lastCustomWallCount;
    this.lastWallCount = currentWallCount;
    this.lastCustomWallCount = state.customWalls?.length || 0;

    // Check if vision has changed based on update mode (optimization)
    if (!forceRecalculate && !wallsChanged && !this.hasSignificantVisionChange(visionSources, updateMode, state)) {
      // Reuse cached polygons
      return { visionPolygons: this.visionPolygons };
    }

    this.calculateVisionPolygons(visionSources, state);

    this.lastVisionSources = visionSources.map(s => ({
      id: s.id,
      x: s.originPixels.x,
      y: s.originPixels.y,
      range: s.visionRangePixels
    }));

    return { visionPolygons: this.visionPolygons };
  }

  hasSignificantVisionChange(visionSources, updateMode = 'on_drop', state) {
    if (visionSources.length !== this.lastVisionSources.length) {
      return true;
    }

    for (let i = 0; i < visionSources.length; i++) {
      const current = visionSources[i];
      const last = this.lastVisionSources[i];

      if (!last) return true;

      const dx = Math.abs(current.originPixels.x - last.x);
      const dy = Math.abs(current.originPixels.y - last.y);

      if (updateMode === 'realtime') {
        // For realtime mode, detect any movement (including fractional pixels)
        if (dx > 0.1 || dy > 0.1 || current.visionRangePixels !== last.range) {
          return true;
        }
      } else if (updateMode === 'per_square') {
        // For per_square mode, detect grid cell changes
        // Use gridConfiguration for cell size to stay consistent
        const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 60;
        const currentGridX = Math.round(current.originPixels.x / gridSize);
        const currentGridY = Math.round(current.originPixels.y / gridSize);
        const lastGridX = Math.round(last.x / gridSize);
        const lastGridY = Math.round(last.y / gridSize);

        if (currentGridX !== lastGridX ||
          currentGridY !== lastGridY ||
          current.visionRangePixels !== last.range) {
          return true;
        }
      } else {
        // For on_drop mode, detect significant position changes
        if (dx > 1 || dy > 1 || current.visionRangePixels !== last.range) {
          return true;
        }
      }
    }

    return false;
  }

  collectVisionSources(state) {
    const sources = [];

    // Use gridConfiguration as the source of truth for consistent coordinate system
    const gridConfig = state.gridConfiguration;
    if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
      return sources;
    }

    const effectiveGridSize = gridConfig.gridCellSize || state.gridSize || 60;

    // Collect vision from dummy tokens
    if (state.dummyTokens && state.dummyTokens.length > 0) {
      state.dummyTokens.forEach(token => {
        if ((token.state === 'active' || token.state === 'activating' || token.state === 'deactivating') && token.visionRadius > 0) {
          const visionRangePixels = token.visionRadius * effectiveGridSize;
          const canvasPos = gridToCanvas(token.gridX, token.gridY, gridConfig, effectiveGridSize);

          sources.push({
            id: `dummy-${token.id}`,
            type: 'dummy_token',
            originPixels: { x: canvasPos.canvasX, y: canvasPos.canvasY },
            visionRangePixels: visionRangePixels,
            fovAngle: 360,
            rotation: 0
          });
        }
      });
    }

    const isGm = state.networkState?.role === 'gamemaster' || !state.networkState?.connected;

    // Always include regular character vision (but restrict enemies for players)
    const useSelectedCharVision = state.selectedChar && !state.selectedChar.isDummyToken && (isGm || state.selectedChar.isPlayer);

    if (useSelectedCharVision) {
      const visionRangeGrid = getVisionRangeGrid(state.selectedChar);
      const visionRangePixels = visionRangeGrid * effectiveGridSize;
      const canvasPos = gridToCanvas(state.selectedChar.gridX, state.selectedChar.gridY, gridConfig, effectiveGridSize);

      sources.push({
        id: state.selectedChar.id,
        type: state.selectedChar.isPlayer ? 'character' : 'enemy',
        originPixels: { x: canvasPos.canvasX, y: canvasPos.canvasY },
        visionRangePixels: visionRangePixels,
        fovAngle: 360,
        rotation: 0
      });

      // If Link Vision is enabled, also include all other player characters
      if (state.settings.linkVision !== false && state.characters && state.characters.length > 0) {
        state.characters.forEach(character => {
          if (character.isPlayer && character.id !== state.selectedChar.id) {
            const characterVisionRangeGrid = getVisionRangeGrid(character);
            const canvasPosOther = gridToCanvas(character.gridX, character.gridY, gridConfig, effectiveGridSize);

            sources.push({
              id: character.id,
              type: 'character',
              originPixels: { x: canvasPosOther.canvasX, y: canvasPosOther.canvasY },
              visionRangePixels: characterVisionRangeGrid * effectiveGridSize,
              fovAngle: 360,
              rotation: 0
            });
          }
        });
      }
    } else if (state.characters && state.characters.length > 0) {
      // If no character is selected, provide vision for all player characters
      state.characters.forEach(character => {
        if (character.isPlayer) {
          const visionRangeGrid = getVisionRangeGrid(character);
          const canvasPosOther = gridToCanvas(character.gridX, character.gridY, gridConfig, effectiveGridSize);

          sources.push({
            id: character.id,
            type: 'character',
            originPixels: { x: canvasPosOther.canvasX, y: canvasPosOther.canvasY },
            visionRangePixels: visionRangeGrid * effectiveGridSize,
            fovAngle: 360,
            rotation: 0
          });
        }
      });
    }

    return sources;
  }

  calculateVisionPolygons(visionSources, state) {
    const isFreeGrid = state.settings?.physicalGridSize === 'freegrid';
    const canvas = state.canvas;

    this.visionPolygons = visionSources.map(source => {
      if (source.visionRangePixels > 0) {
        // Merge customWalls (from draw tool) — already in FVTT format, no conversion needed
        const allWalls = [...(state.mapWalls || []), ...(state.customWalls || [])];
        const polygon = this.calculateSmoothVisionPolygon(
          source.originPixels,
          source.visionRangePixels,
          allWalls,
          state.mapDataDimensions || state.gridConfiguration, // Ensure consistent with polygon vision
          state.gridConfiguration?.gridCellSize || state.gridSize,
          state.gridConfiguration?.gridOffsetX || state.gridOffsetX,
          state.gridConfiguration?.gridOffsetY || state.gridOffsetY,
          {
            angle: source.fovAngle,
            rotation: source.rotation,
            rays: 72,
            isFreeGrid: isFreeGrid,
            canvas: canvas,
            gridConfig: state.gridConfiguration  // Add grid configuration
          }
        );
        return polygon;
      }
      return null;
    }).filter(polygon => polygon && polygon.length > 0);
  }

  calculateSmoothVisionPolygon(origin, radius, wallData, mapDimensions, gridSize, gridOffsetX, gridOffsetY, options = {}) {
    if (!origin || typeof origin.x !== 'number' || typeof origin.y !== 'number' || radius <= 0) {
      return [];
    }

    if (!wallData || !Array.isArray(wallData) || !mapDimensions) {
      const circlePoints = [];
      const rays = options.rays || 120;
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
      return [];
    }

    const {
      angle = 360,
      rotation = 0,
      rays = 120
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

    // Detect free grid mode and use appropriate coordinate transformation
    const isFreeGrid = options.isFreeGrid || false;
    const canvas = options.canvas;

    // Use unified coordinate transformation for consistency with polygon vision
    const transformedWalls = sightBlockingWalls.map(wall => {
      if (wall.c && wall.c.length === 4) {
        const [x0, y0, x1, y1] = wall.c;

        // Use unified transformation system consistent with polygon vision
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

          const endpointKey = `${endpoint.x.toFixed(2)},${endpoint.y.toFixed(2)}`;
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
    const proximityToleranceSq = 0.5;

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

  hasVisionChanged(visionSources) {
    if (visionSources.length !== this.lastVisionSources.length) {
      return true;
    }

    for (let i = 0; i < visionSources.length; i++) {
      const current = visionSources[i];
      const last = this.lastVisionSources[i];

      if (!last) return true;

      const dx = Math.abs(current.originPixels.x - last.x);
      const dy = Math.abs(current.originPixels.y - last.y);

      if (dx > 0.01 || dy > 0.01 || current.visionRangePixels !== last.range) {
        return true;
      }
    }

    return false;
  }

  createFullVisionPolygon(state) {
    const canvas = state.canvas;
    if (!canvas) {
      return [];
    }

    // Return a polygon that covers the entire canvas for full vision
    return [
      { x: 0, y: 0 },
      { x: canvas.width, y: 0 },
      { x: canvas.width, y: canvas.height },
      { x: 0, y: canvas.height }
    ];
  }

  isPointInPolygon(x, y, polygon) {
    if (!polygon || polygon.length < 3) return false;

    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;

      const intersect = ((yi > y) !== (yj > y)) &&
        (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }
}
