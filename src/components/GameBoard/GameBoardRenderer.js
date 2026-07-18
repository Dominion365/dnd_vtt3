import { transformMapCoordsToCanvas, transformMapCoordsToCanvasFreeGrid } from '../../utils/mapLoader';
import { calculateGridPath, calculatePathDistance, formatDistance, getPathMidpoint } from '../../utils/dragRuler';
import { findPath, isStraightLineBlocked } from '../../utils/pathfinding';
import { getRenderedGridMetrics } from './GameBoardInputHelpers';

// LAYER 2 OPTIMIZATION: Cache for pathfinding results during drag
// Prevents recalculating path every frame - only updates when grid cell changes or 100ms passes
const pathfindingCache = {
  lastStartX: null,
  lastStartY: null,
  lastEndX: null,
  lastEndY: null,
  lastPath: null,
  lastTimestamp: 0,
  isBlocked: false,
  THROTTLE_MS: 100  // Only recalculate every 100ms minimum
};
import { hexToRgb, hexToRgba } from './GameBoardHelpers';
import { getSizeScale, getSizeSpaceOccupation } from '../../config/sizeModifiers';
import { getActiveEffects, getConcentrationSpell, EFFECT_TYPES } from '../../systems/SpellEffectManager';
import { areEntitiesAllied, isValidSpellTarget } from '../../utils/targetSelection';

const getCanvasPixelRatio = (canvas) =>
  Number(canvas?.__vttDevicePixelRatio) || window.devicePixelRatio || 1;

// Re-export for convenience if needed, but mainly used internally
export { hexToRgb, hexToRgba };

// Module-scoped cache for the grid Path2D. The grid geometry only depends on
// (gridSize, gridCols, gridRows, startX, startY) — pan/zoom and styling are
// applied to the ctx at stroke time and don't require rebuilding the path.
// Without this cache, drawGrid issued one beginPath/stroke pair per line
// (potentially hundreds of GL calls per frame); now it's a single stroke call.
const gridPathCache = {
  path: null,
  gridSize: null,
  gridCols: null,
  gridRows: null,
  startX: null,
  startY: null,
};

const buildGridPath = (gridSize, gridCols, gridRows, startX, startY) => {
  const path = new Path2D();
  const endY = startY + gridRows * gridSize;
  const endX = startX + gridCols * gridSize;
  for (let x = 0; x <= gridCols; x++) {
    const px = startX + x * gridSize;
    path.moveTo(px, startY);
    path.lineTo(px, endY);
  }
  for (let y = 0; y <= gridRows; y++) {
    const py = startY + y * gridSize;
    path.moveTo(startX, py);
    path.lineTo(endX, py);
  }
  return path;
};

export const drawGrid = (ctx, state, canvasRef) => {
  const { mapDimensions, zoomScale, panOffsetX, panOffsetY } = state;
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  // Safe check with fallback values to prevent white flashes
  if (!gridSize || !isFinite(gridSize) || gridSize <= 0) return;

  const canvas = canvasRef.current;
  if (!canvas) return;

  // Get grid dimensions with safe fallbacks
  const gridCols = state.gridConfiguration?.gridColumns || Math.floor(canvas.width / gridSize);
  const gridRows = state.gridConfiguration?.gridRows || Math.floor(canvas.height / gridSize);

  // Ensure valid grid dimensions
  if (!gridCols || !gridRows || !isFinite(gridCols) || !isFinite(gridRows)) {
    return;
  }

  const startX = gridOffsetX;
  const startY = gridOffsetY;

  // Rebuild the cached Path2D only when the grid geometry actually changes.
  if (
    !gridPathCache.path ||
    gridPathCache.gridSize !== gridSize ||
    gridPathCache.gridCols !== gridCols ||
    gridPathCache.gridRows !== gridRows ||
    gridPathCache.startX !== startX ||
    gridPathCache.startY !== startY
  ) {
    gridPathCache.path = buildGridPath(gridSize, gridCols, gridRows, startX, startY);
    gridPathCache.gridSize = gridSize;
    gridPathCache.gridCols = gridCols;
    gridPathCache.gridRows = gridRows;
    gridPathCache.startX = startX;
    gridPathCache.startY = startY;
  }

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Convert hex color to RGB for alpha transparency
  const gridColor = state.settings.gridColor || '#000000';
  const r = parseInt(gridColor.slice(1, 3), 16);
  const g = parseInt(gridColor.slice(3, 5), 16);
  const b = parseInt(gridColor.slice(5, 7), 16);
  const alpha = 1 - (state.settings.gridTransparency || 0);

  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
  ctx.lineWidth = 1 / zoomScale;

  try {
    ctx.stroke(gridPathCache.path);
  } catch (error) {
    console.warn('Error drawing grid:', error);
  }

  ctx.restore();
};

export const drawWalls = (ctx, state, canvasRef, videoRef) => {
  const { mapWalls, mapDataDimensions: mapDataDims, zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  if (!mapWalls || mapWalls.length === 0 || !mapDataDims) return;

  const canvas = canvasRef.current;
  const video = videoRef.current;
  if (!canvas) return;

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  mapWalls.forEach(wall => {
    if (!wall.c || wall.c.length !== 4) return;

    const [x1, y1, x2, y2] = wall.c;

    // Transform map coordinates to canvas coordinates
    // Use unified transformation logic with gridConfiguration
    const p1 = transformMapCoordsToCanvas(x1, y1, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
    const p2 = transformMapCoordsToCanvas(x2, y2, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

    const isDoor = wall.door === 1 || wall.door === 2;
    const isOpen = wall.ds === 1;
    const isLocked = wall.ds === 2;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);

    if (isDoor) {
      if (isLocked) {
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 4;
      } else if (isOpen) {
        ctx.strokeStyle = '#00FF00';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
      } else {
        ctx.strokeStyle = '#FFFF00';
        ctx.lineWidth = 3;
      }
    } else {
      ctx.strokeStyle = wall.sight === 20 ? '#FFFFFF' : '#888888';
      ctx.lineWidth = wall.sight === 20 ? 3 : 2;
    }

    ctx.stroke();
    ctx.setLineDash([]);
  });

  ctx.restore();
};

/**
 * Helper function to check if a line segment intersects with a rectangle
 * Used to determine if a wall is drawn over a level trigger zone
 */
const lineIntersectsRect = (x1, y1, x2, y2, rectMinX, rectMinY, rectMaxX, rectMaxY) => {
  // Check if either endpoint is inside the rectangle
  const pointInRect = (px, py) =>
    px >= rectMinX && px <= rectMaxX && py >= rectMinY && py <= rectMaxY;

  if (pointInRect(x1, y1) || pointInRect(x2, y2)) {
    return true;
  }

  // Check if line intersects any edge of the rectangle
  const lineIntersectsLine = (x1, y1, x2, y2, x3, y3, x4, y4) => {
    const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
    if (denom === 0) return false; // Parallel lines

    const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
    const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;

    return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
  };

  // Check intersection with all four edges of the rectangle
  return (
    lineIntersectsLine(x1, y1, x2, y2, rectMinX, rectMinY, rectMaxX, rectMinY) || // Top edge
    lineIntersectsLine(x1, y1, x2, y2, rectMaxX, rectMinY, rectMaxX, rectMaxY) || // Right edge
    lineIntersectsLine(x1, y1, x2, y2, rectMinX, rectMaxY, rectMaxX, rectMaxY) || // Bottom edge
    lineIntersectsLine(x1, y1, x2, y2, rectMinX, rectMinY, rectMinX, rectMaxY)    // Left edge
  );
};

/**
 * Check if a wall line is within any building entry trigger zone
 * @param {number} x1 - Wall start X (map coordinates)
 * @param {number} y1 - Wall start Y (map coordinates)
 * @param {number} x2 - Wall end X (map coordinates)
 * @param {number} y2 - Wall end Y (map coordinates)
 * @param {Array} buildingEntryZones - Array of building entry zones
 * @returns {boolean} True if wall is in a trigger zone
 */
const isWallInLevelTriggerZone = (x1, y1, x2, y2, buildingEntryZones) => {
  if (!buildingEntryZones || buildingEntryZones.length === 0) return false;

  for (const zone of buildingEntryZones) {
    if (zone.shape === 'rectangle' || !zone.shape) {
      const minX = Math.min(zone.startX, zone.endX);
      const maxX = Math.max(zone.startX, zone.endX);
      const minY = Math.min(zone.startY, zone.endY);
      const maxY = Math.max(zone.startY, zone.endY);

      if (lineIntersectsRect(x1, y1, x2, y2, minX, minY, maxX, maxY)) {
        return true;
      }
    }
  }

  return false;
};

export const drawCustomWalls = (ctx, state, canvasRef) => {
  const { customWalls, wallDrawingMode, zoomScale, panOffsetX, panOffsetY, mapDataDimensions, mapZones, levelsPanel } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  if (!customWalls || customWalls.length === 0) return;

  // Get building entry zones for level trigger zone detection
  const buildingEntryZones = mapZones?.buildingEntryZones || [];
  const isInLevelsMode = levelsPanel?.active;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Draw all custom walls (transform from map coordinates to canvas coordinates)
  customWalls.forEach(wall => {
    if (!wall.c || wall.c.length !== 4) return;

    const [x1, y1, x2, y2] = wall.c;

    // Transform map coordinates to canvas coordinates (same as regular walls)
    const p1 = transformMapCoordsToCanvas(x1, y1, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
    const p2 = transformMapCoordsToCanvas(x2, y2, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

    const isSelected = wallDrawingMode.selectedWall === wall._id;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);

    // Determine wall color based on type
    let wallColor = '#FFFFFF'; // Default white for movement walls
    if (wall.sight === 20) {
      wallColor = '#4A90E2'; // Blue for sight walls
    }
    if (wall.door === 1) {
      wallColor = '#FFD700'; // Gold for doors
    }

    // Check if wall is in a level trigger zone - use purple color
    const isInTriggerZone = isInLevelsMode && isWallInLevelTriggerZone(x1, y1, x2, y2, buildingEntryZones);
    if (isInTriggerZone) {
      wallColor = '#9B59B6'; // Purple for walls in level trigger zones
    }

    // Highlight selected wall
    if (isSelected) {
      ctx.strokeStyle = '#00FF00'; // Green for selected
      ctx.lineWidth = 5;
    } else {
      ctx.strokeStyle = wallColor;
      ctx.lineWidth = 3;
    }

    ctx.stroke();
  });

  // Draw wall preview if currently drawing (preview coordinates are also in map space)
  if (wallDrawingMode.currentWall) {
    const { startX, startY, endX, endY } = wallDrawingMode.currentWall;

    // Transform preview coordinates from map space to canvas space
    const p1 = transformMapCoordsToCanvas(startX, startY, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
    const p2 = transformMapCoordsToCanvas(endX, endY, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = '#FFFF00'; // Yellow for preview
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]); // Dashed line for preview
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash

    // Draw endpoints
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p2.x, p2.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
};

export const drawDoors = (ctx, state, canvasRef, videoRef, doorIcons) => {
  const { doors, mapDataDimensions: mapDataDims, zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  if (!doors || doors.length === 0 || !mapDataDims || !doorIcons.closed || !doorIcons.opened) return;

  const canvas = canvasRef.current;
  const video = videoRef.current;
  if (!canvas) return;

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Calculate viewport bounds for culling
  const viewportLeft = -panOffsetX / zoomScale;
  const viewportRight = (ctx.canvas.width - panOffsetX) / zoomScale;
  const viewportTop = -panOffsetY / zoomScale;
  const viewportBottom = (ctx.canvas.height - panOffsetY) / zoomScale;

  // Icon size is based on gridSize (which is now correctly scaled for all modes)
  let iconSize = gridSize * 0.4 * (state.settings.doorIconScale || 1);
  const halfIcon = iconSize / 2;

  doors.forEach(door => {
    if (!door.c || door.c.length !== 4) return;

    const [x1, y1, x2, y2] = door.c;

    const p1 = transformMapCoordsToCanvas(x1, y1, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
    const p2 = transformMapCoordsToCanvas(x2, y2, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

    const centerX = (p1.x + p2.x) / 2;
    const centerY = (p1.y + p2.y) / 2;

    // Viewport culling - skip doors outside visible area
    if (centerX + halfIcon < viewportLeft ||
      centerX - halfIcon > viewportRight ||
      centerY + halfIcon < viewportTop ||
      centerY - halfIcon > viewportBottom) {
      return;
    }

    const isOpen = door.ds === 1;
    const icon = isOpen ? doorIcons.opened : doorIcons.closed;

    ctx.drawImage(
      icon,
      centerX - halfIcon,
      centerY - halfIcon,
      iconSize,
      iconSize
    );
  });

  ctx.restore();
};

export const drawMovementRange = (ctx, state, character, reachableCells) => {
  const { zoomScale, panOffsetX, panOffsetY } = state;
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  ctx.fillStyle = `rgba(${hexToRgb(character.themeColor)}, 0.2)`;

  // Draw all reachable cells (pathfinding-validated)
  reachableCells.forEach(cellKey => {
    const [x, y] = cellKey.split(',').map(Number);
    const cellX = gridOffsetX + x * gridSize;
    const cellY = gridOffsetY + y * gridSize;
    ctx.fillRect(cellX, cellY, gridSize, gridSize);
  });

  ctx.restore();
};

export const drawLegalMovesOverlay = (ctx, state, reachableCells) => {
  const { zoomScale, panOffsetX, panOffsetY, selectedChar, movementMode, characters } = state;
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';

  // Determine the active character (either from movement mode or selected)
  let activeChar = selectedChar;
  if (movementMode?.active && movementMode.characterId) {
    activeChar = characters?.find(c => c.id === movementMode.characterId);
  }

  // Get token size for the active character
  const sizeOccupation = activeChar ? getSizeSpaceOccupation(activeChar.size) : { width: 1, height: 1 };
  const tokenWidth = sizeOccupation.width || 1;
  const tokenHeight = sizeOccupation.height || 1;

  // For large creatures, we need to show all cells that any part of the creature could occupy
  // Each anchor position in reachableCells represents where the top-left corner can go
  // We need to expand this to show all cells the creature would cover at each position
  const allOccupiedCells = new Set();

  reachableCells.forEach(cellKey => {
    const [anchorX, anchorY] = cellKey.split(',').map(Number);
    // Add all cells this token would occupy at this anchor position
    for (let dx = 0; dx < tokenWidth; dx++) {
      for (let dy = 0; dy < tokenHeight; dy++) {
        allOccupiedCells.add(`${anchorX + dx},${anchorY + dy}`);
      }
    }
  });

  // Draw all cells where any part of the creature could be
  allOccupiedCells.forEach(cellKey => {
    const [x, y] = cellKey.split(',').map(Number);
    const cellX = gridOffsetX + x * gridSize;
    const cellY = gridOffsetY + y * gridSize;
    ctx.fillRect(cellX, cellY, gridSize, gridSize);
  });

  ctx.restore();
};

/**
 * Draw dash movement overlay (orange) for cells reachable only with dash action
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Set<string>} dashReachableCells - Set of cell keys reachable only via dash
 */
export const drawDashMovesOverlay = (ctx, state, dashReachableCells) => {
  if (!dashReachableCells || dashReachableCells.size === 0) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Orange color for dash movement (D&D 5e dash action)
  ctx.fillStyle = 'rgba(255, 165, 0, 0.35)';

  dashReachableCells.forEach(cellKey => {
    const [x, y] = cellKey.split(',').map(Number);
    const cellX = gridOffsetX + x * gridSize;
    const cellY = gridOffsetY + y * gridSize;
    ctx.fillRect(cellX, cellY, gridSize, gridSize);
  });

  ctx.restore();
};

export const drawTargetingRange = (ctx, state, character, range, attackType) => {
  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const centerX = gridOffsetX + character.gridX * gridSize + gridSize / 2;
  const centerY = gridOffsetY + character.gridY * gridSize + gridSize / 2;
  const radius = range * gridSize;

  // Choose color based on attack type
  let rangeColor = 'rgba(255, 0, 0, 0.15)'; // Red for ranged
  let borderColor = 'rgba(255, 0, 0, 0.5)';

  if (attackType === 'melee') {
    rangeColor = 'rgba(255, 165, 0, 0.2)'; // Orange for melee
    borderColor = 'rgba(255, 165, 0, 0.6)';
  } else if (attackType === 'grenade') {
    rangeColor = 'rgba(255, 255, 0, 0.15)'; // Yellow for grenade
    borderColor = 'rgba(255, 255, 0, 0.5)';
  } else if (attackType === 'grapple' || attackType === 'shove') {
    rangeColor = 'rgba(147, 112, 219, 0.2)'; // Purple for grapple/shove
    borderColor = 'rgba(147, 112, 219, 0.6)';
  }

  // Draw range circle
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = rangeColor;
  ctx.fill();

  // Draw border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2 / zoomScale;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
};

/**
 * Draw target highlighting for entities within targeting range
 * Highlights valid targets with colored rings and shows friendly-fire warnings
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Object} attacker - The attacking character
 */
export const drawTargetHighlighting = (ctx, state, attacker) => {
  if (!state.targetingMode?.active || !attacker) return;

  const { zoomScale, panOffsetX, panOffsetY, characters, enemies } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const range = state.targetingMode.range || 1;
  const hoveredTargetId = state.targetingMode.hoveredTargetId;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const allEntities = [...characters, ...enemies];
  const attackerId = state.targetingMode.characterId;

  allEntities.forEach(entity => {
    // Skip self
    if (entity.id === attackerId) return;

    // Calculate distance to target
    const dx = entity.gridX - attacker.gridX;
    const dy = entity.gridY - attacker.gridY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Skip if out of range
    if (distance > range) return;

    const {
      centerX: entityCenterX,
      centerY: entityCenterY,
      tokenRadius,
      ringPadding
    } = getEntityTargetGeometry(entity, state, gridSize, gridOffsetX, gridOffsetY);

    // Determine if this is an ally (friendly fire)
    const isAlly = entity.isPlayer === attacker.isPlayer;
    const isHovered = entity.id === hoveredTargetId;

    // Draw highlight ring
    ctx.beginPath();
    ctx.arc(entityCenterX, entityCenterY, tokenRadius + ringPadding, 0, Math.PI * 2);

    if (isAlly) {
      // Friendly fire warning - yellow/orange pulsing ring
      const time = Date.now() / 300;
      const pulse = Math.sin(time) * 0.3 + 0.7;
      ctx.strokeStyle = `rgba(255, 200, 0, ${pulse})`;
      ctx.lineWidth = (isHovered ? 5 : 3) / zoomScale;

      // Draw warning triangles around ally targets
      ctx.stroke();
      drawFriendlyFireWarning(ctx, entityCenterX, entityCenterY, tokenRadius + ringPadding * 1.8, zoomScale);
    } else {
      // Enemy target - red ring
      if (isHovered) {
        // Bright highlight when hovered
        ctx.strokeStyle = 'rgba(255, 50, 50, 1.0)';
        ctx.lineWidth = 5 / zoomScale;
        ctx.shadowColor = '#FF0000';
        ctx.shadowBlur = 15;
      } else {
        // Normal valid target indicator
        ctx.strokeStyle = 'rgba(255, 100, 100, 0.7)';
        ctx.lineWidth = 3;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Draw crosshair reticle for hovered targets
    if (isHovered) {
      drawTargetReticle(ctx, entityCenterX, entityCenterY, tokenRadius + ringPadding * 1.45, isAlly);
    }
  });

  ctx.restore();
};

/**
 * Draw a friendly-fire warning indicator around an ally target
 */
const drawFriendlyFireWarning = (ctx, centerX, centerY, radius, zoomScale) => {
  const time = Date.now() / 500;
  const rotation = time % (Math.PI * 2);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  // Draw warning triangles at cardinal positions
  ctx.fillStyle = 'rgba(255, 200, 0, 0.9)';
  const triangleSize = 8 / zoomScale;

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI / 2);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    // Draw exclamation mark style triangle
    ctx.beginPath();
    ctx.moveTo(0, -triangleSize);
    ctx.lineTo(triangleSize * 0.6, triangleSize * 0.5);
    ctx.lineTo(-triangleSize * 0.6, triangleSize * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
};

/**
 * Draw a targeting reticle around the hovered target
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {number} centerX - Center X position
 * @param {number} centerY - Center Y position
 * @param {number} radius - Reticle radius
 * @param {boolean} isFriendly - Whether this is a friendly target
 * @param {string} overrideColor - Optional override color for spell targeting
 */
const drawTargetReticle = (ctx, centerX, centerY, radius, isFriendly, overrideColor = null) => {
  const time = Date.now() / 1000;
  const rotation = time * 0.5;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  // Reticle color based on target type or override
  let reticleColor;
  if (overrideColor) {
    reticleColor = overrideColor;
  } else {
    reticleColor = isFriendly ? 'rgba(255, 200, 0, 0.9)' : 'rgba(255, 50, 50, 0.9)';
  }
  ctx.strokeStyle = reticleColor;
  ctx.lineWidth = 2;

  // Draw corner brackets of reticle
  const bracketLength = radius * 0.4;
  const gap = Math.PI / 8;

  for (let i = 0; i < 4; i++) {
    const startAngle = (i * Math.PI / 2) + gap;
    const endAngle = ((i + 1) * Math.PI / 2) - gap;

    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.stroke();

    // Draw tick marks at corners
    const tickAngle = startAngle - gap / 2;
    const innerRadius = radius - 5;
    const outerRadius = radius + 5;

    ctx.beginPath();
    ctx.moveTo(Math.cos(tickAngle) * innerRadius, Math.sin(tickAngle) * innerRadius);
    ctx.lineTo(Math.cos(tickAngle) * outerRadius, Math.sin(tickAngle) * outerRadius);
    ctx.stroke();
  }

  // Draw crosshair lines for warning (friendly fire or wrong target)
  const isWarning = isFriendly && !overrideColor;
  if (isWarning) {
    ctx.strokeStyle = 'rgba(255, 200, 0, 0.6)';
    ctx.setLineDash([4, 4]);

    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(-radius * 1.3, 0);
    ctx.lineTo(-radius * 0.6, 0);
    ctx.moveTo(radius * 0.6, 0);
    ctx.lineTo(radius * 1.3, 0);
    ctx.stroke();

    // Vertical line
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.3);
    ctx.lineTo(0, -radius * 0.6);
    ctx.moveTo(0, radius * 0.6);
    ctx.lineTo(0, radius * 1.3);
    ctx.stroke();

    ctx.setLineDash([]);
  }

  ctx.restore();
};

/**
 * Spell targeting color constants
 */
const SPELL_TARGET_COLORS = {
  ATTACK_VALID: 'rgba(255, 80, 80, 0.9)',      // Red for valid attack targets (enemies)
  HEAL_BUFF_VALID: 'rgba(74, 144, 226, 0.9)',  // Blue for valid heal/buff targets (allies)
  SELF_TARGET: 'rgba(74, 144, 226, 0.9)',      // Blue for self-targeting
  WARNING: 'rgba(255, 200, 0, 0.9)',            // Yellow for wrong target warnings
  ATTACK_GLOW: '#FF5050',
  HEAL_BUFF_GLOW: '#4A90E2',
  WARNING_GLOW: '#FFC800'
};

/**
 * Match targeting markers to the same center and visual radius used by tokens.
 * Multi-square creatures store gridX/gridY at the top-left of their footprint,
 * while Tiny and Small creatures occupy one square but render below full size.
 */
const getEntityTargetGeometry = (entity, state, gridSize, gridOffsetX, gridOffsetY) => {
  const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;
  const sizeScale = entity.sizeScale || getSizeScale(entity.size) || 1;
  const shouldDrawRing = entity.isPlayer
    ? (state.settings?.playerRingDisplay || 'colored') !== 'none'
    : (state.settings?.enemyRingDisplay || 'red') !== 'none';
  const baseTokenSize = shouldDrawRing ? gridSize * 0.85 : gridSize * 0.94;

  return {
    centerX: gridOffsetX + entity.gridX * gridSize + (occupationWidth * gridSize) / 2,
    centerY: gridOffsetY + entity.gridY * gridSize + (occupationHeight * gridSize) / 2,
    tokenRadius: (baseTokenSize * sizeScale) / 2,
    ringPadding: Math.max(3, gridSize * 0.12 * sizeScale)
  };
};

/**
 * Draw spell-specific target highlighting based on spell intent
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Object} caster - The spell caster
 * @param {string} spellIntent - 'damage' | 'healing' | 'buff' | 'debuff' | 'utility'
 * @param {Array} selectedTargets - Array of selected target IDs for multi-target spells
 */
export const drawSpellTargetHighlighting = (ctx, state, caster, spellIntent, selectedTargets = []) => {
  if (!state.spellCastingState?.active || !caster) return;

  const { zoomScale, panOffsetX, panOffsetY, characters, enemies } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const hoveredTargetId = state.spellCastingState?.hoveredTargetId;
  const targetingMode = state.spellCastingState?.targetingMode;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Combine legacy encounter entities with the map-backed VTT entities.
  const allCharacters = Array.isArray(characters) ? characters : Array.from(characters?.values() || []);
  const allEnemies = Array.isArray(enemies) ? enemies : Array.from(enemies?.values() || []);
  const entitySources = [
    ...Array.from(state.playerCharacters?.values() || []),
    ...Array.from(state.entityInstances?.values() || []),
    // Live board tokens carry the authoritative position and combat HP.
    ...allCharacters,
    ...allEnemies
  ];
  const allEntities = [...new Map(entitySources
    .filter(entity => entity?.id != null)
    .map(entity => [String(entity.id), entity])).values()];

  // For self-targeting spells, draw reticle on caster
  if (targetingMode?.type === 'self') {
    const {
      centerX: casterCenterX,
      centerY: casterCenterY,
      tokenRadius,
      ringPadding
    } = getEntityTargetGeometry(caster, state, gridSize, gridOffsetX, gridOffsetY);

    // Draw blue highlight for self-targeting
    ctx.beginPath();
    ctx.arc(casterCenterX, casterCenterY, tokenRadius + ringPadding, 0, Math.PI * 2);
    ctx.strokeStyle = SPELL_TARGET_COLORS.SELF_TARGET;
    ctx.lineWidth = 4;
    ctx.shadowColor = SPELL_TARGET_COLORS.HEAL_BUFF_GLOW;
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw reticle
    drawTargetReticle(ctx, casterCenterX, casterCenterY, tokenRadius + ringPadding * 1.45, false, SPELL_TARGET_COLORS.SELF_TARGET);

    ctx.restore();
    return;
  }

  allEntities.forEach(entity => {
    // Skip caster (handled separately for self-targeting)
    if (entity.id === caster.id) return;

    // Skip dead entities
    const currentHp = entity.hp ?? entity.hitPoints?.current ?? entity.currentHp ?? entity.currentHP ?? 0;
    if (currentHp <= 0) return;

    // Determine if entity is an ally or enemy relative to caster
    const isAlly = areEntitiesAllied(caster, entity);

    const {
      centerX: entityCenterX,
      centerY: entityCenterY,
      tokenRadius,
      ringPadding
    } = getEntityTargetGeometry(entity, state, gridSize, gridOffsetX, gridOffsetY);

    const isHovered = entity.id === hoveredTargetId;
    const isSelected = selectedTargets.some(targetId => String(targetId) === String(entity.id));

    const rangeInSquares = Number.isFinite(targetingMode?.range)
      ? Math.ceil(targetingMode.range / 5)
      : Infinity;
    const distance = Math.max(
      Math.abs(entity.gridX - caster.gridX),
      Math.abs(entity.gridY - caster.gridY)
    );
    const isVisible = !state.settings?.fogOfWarEnabled ||
      state.settings?.gauntletArenaMode ||
      state.visibleCells?.has(`${entity.gridX},${entity.gridY}`);
    const isEligible = distance <= rangeInSquares &&
      isVisible &&
      isValidSpellTarget(targetingMode, caster, entity);

    if (!isSelected) {
      if (!isEligible) return;

      // Viable targets get a quiet outer ring; motion is reserved for selection.
      ctx.beginPath();
      ctx.arc(entityCenterX, entityCenterY, tokenRadius + ringPadding, 0, Math.PI * 2);
      ctx.strokeStyle = isAlly
        ? isHovered ? 'rgba(104, 181, 127, 0.9)' : 'rgba(104, 181, 127, 0.62)'
        : isHovered ? 'rgba(176, 74, 54, 0.9)' : 'rgba(149, 58, 43, 0.62)';
      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.stroke();
      return;
    }

    drawFantasyTargetWheel(ctx, entityCenterX, entityCenterY, tokenRadius + ringPadding * 1.35, {
      allied: isAlly,
      hovered: isHovered,
      selected: isSelected
    });
  });

  ctx.restore();
};

export const drawPath = (ctx, state, currentPath) => {
  if (!currentPath || currentPath.length < 2) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Draw path line
  ctx.strokeStyle = state.selectedChar ? state.selectedChar.themeColor : '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  const startX = gridOffsetX + currentPath[0].gridX * gridSize + gridSize / 2;
  const startY = gridOffsetY + currentPath[0].gridY * gridSize + gridSize / 2;
  ctx.moveTo(startX, startY);

  for (let i = 1; i < currentPath.length; i++) {
    const x = gridOffsetX + currentPath[i].gridX * gridSize + gridSize / 2;
    const y = gridOffsetY + currentPath[i].gridY * gridSize + gridSize / 2;
    ctx.lineTo(x, y);
  }

  ctx.stroke();

  // Draw path waypoints
  ctx.fillStyle = state.selectedChar ? state.selectedChar.themeColor : '#FFFFFF';
  for (let i = 1; i < currentPath.length - 1; i++) {
    const x = gridOffsetX + currentPath[i].gridX * gridSize + gridSize / 2;
    const y = gridOffsetY + currentPath[i].gridY * gridSize + gridSize / 2;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
};

export const drawCharacters = (ctx, state, canvasRef, loadedImages, isDragging, draggedCharacter, frameRotation, animationManager) => {
  const { characters, enemies, zoomScale, panOffsetX, panOffsetY } = state;
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  // Combine all entities
  let allEntities = [...characters, ...enemies];

  // Sort entities for Z-ordering (Painter's Algorithm: Draw bottom layers first)
  // 1. Size: Larger tokens (G, H, L) drawn first (bottom), Smaller (M, S, T) drawn last (top)
  // 2. Priority: Selected/Active tokens always drawn last (top) to ensure visibility
  const getSizeValue = (size) => {
    const map = { 'T': 1, 'S': 2, 'M': 3, 'L': 4, 'H': 5, 'G': 6 };
    return map[size] || 3; // Default Medium
  };

  const currentTurnId = state.turnOrder?.[state.currentTurnIndex]?.id;
  const selectedId = state.selectedChar?.id;

  allEntities.sort((a, b) => {
    const isA_Priority = (a.id === selectedId) || (a.id === currentTurnId);
    const isB_Priority = (b.id === selectedId) || (b.id === currentTurnId);

    // Priority items always come last (higher index)
    if (isA_Priority && !isB_Priority) return 1;
    if (!isA_Priority && isB_Priority) return -1;

    // Sort by Size Descending (Largest at index 0 -> Drawn First -> Bottom)
    // Value: G(6) > T(1). b.size(6) - a.size(1) = 5.
    // Result: Positive -> b comes before a? Sort order: [b, a].
    // [G, T]. G drawn first. T drawn second. Correct.
    return getSizeValue(b.size) - getSizeValue(a.size);
  });

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Offsets are now unified in gridConfiguration/state.gridOffsetX
  let effectiveOffsetX = gridOffsetX;
  let effectiveOffsetY = gridOffsetY;

  allEntities.forEach(entity => {
    // Draw ghost token at original position if there's pending movement
    if (state.pendingMovement && entity.id === state.pendingMovement.characterId) {
      const ghostEntity = {
        ...entity,
        gridX: state.pendingMovement.fromX,
        gridY: state.pendingMovement.fromY
      };
      drawToken(ctx, state, ghostEntity, effectiveOffsetX, effectiveOffsetY, gridSize, entity === state.selectedChar, loadedImages, frameRotation, animationManager, 0.4);
    }

    if (isDragging && draggedCharacter && entity.id === draggedCharacter.id) {
      return;
    }

    drawToken(ctx, state, entity, effectiveOffsetX, effectiveOffsetY, gridSize, entity === state.selectedChar, loadedImages, frameRotation, animationManager);
  });

  ctx.restore();
};

/**
 * Helper function to determine if an entity is dying (0 HP but has death saves to roll)
 * Player characters at 0 HP with less than 3 death save failures are "dying"
 */
const isEntityDying = (entity) => {
  const currentHP = entity.hp ?? entity.hitPoints?.current ?? 0;
  if (currentHP > 0) return false;

  // Only player characters have death saves
  if (!entity.isPlayer) return false;

  // Check death saves - if they have less than 3 failures, they're still dying (can be saved)
  const deathSaves = entity.deathSaves || { successes: 0, failures: 0 };
  return deathSaves.failures < 3;
};

/**
 * Helper function to determine if an entity is dead (0 HP and no death saves or 3 failures)
 * Enemies at 0 HP are dead immediately
 * Player characters at 0 HP with 3 death save failures are dead
 */
const isEntityDead = (entity) => {
  const currentHP = entity.hp ?? entity.hitPoints?.current ?? 0;
  if (currentHP > 0) return false;

  // Enemies don't have death saves - they're dead at 0 HP
  if (!entity.isPlayer) return true;

  // Player characters are dead if they have 3 death save failures
  const deathSaves = entity.deathSaves || { successes: 0, failures: 0 };
  return deathSaves.failures >= 3;
};

const drawSpiritualWeaponToken = (ctx, entity, x, y, tokenSize, gridSize, opacity = 1, isBoardFlipped = false, hideWeapon = false) => {
  const color = entity.themeColor || '#add8e6';
  const secondaryColor = '#ffffff';
  const weaponType = (entity.spiritualWeaponType || 'mace').toLowerCase();
  const time = Date.now() / 1000;
  const bob = Math.sin(time * 3.2) * gridSize * 0.035;
  const radius = tokenSize * 0.5;

  ctx.save();
  ctx.globalAlpha *= opacity;

  const baseGradient = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
  baseGradient.addColorStop(0, 'rgba(210, 230, 255, 0.18)');
  baseGradient.addColorStop(0.7, 'rgba(120, 170, 255, 0.08)');
  baseGradient.addColorStop(1, 'rgba(120, 170, 255, 0)');
  ctx.fillStyle = baseGradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = secondaryColor;
  ctx.globalAlpha *= 0.82;
  ctx.lineWidth = Math.max(2, gridSize * 0.035);
  ctx.shadowColor = color;
  ctx.shadowBlur = gridSize * 0.12;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = opacity;
  ctx.fillStyle = 'rgba(5, 8, 20, 0.34)';
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.ellipse(x, y + gridSize * 0.18, gridSize * 0.2, gridSize * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  if (hideWeapon) {
    ctx.restore();
    return;
  }

  const idleRotation = -0.72 + Math.sin(time * 2.4) * 0.08;
  ctx.translate(x, y - gridSize * 0.04 + bob);
  ctx.rotate((isBoardFlipped ? Math.PI : 0) + idleRotation);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = gridSize * 0.14;

  const strokeLine = (fromY, toY, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(0, fromY);
    ctx.lineTo(0, toY);
    ctx.stroke();

    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = width * 0.42;
    ctx.beginPath();
    ctx.moveTo(0, fromY);
    ctx.lineTo(0, toY);
    ctx.stroke();
  };

  strokeLine(
    weaponType === 'spear' ? gridSize * 0.3 : gridSize * 0.22,
    weaponType === 'spear' ? -gridSize * 0.34 : -gridSize * 0.2,
    weaponType === 'spear' || weaponType === 'sword' ? gridSize * 0.055 : gridSize * 0.08
  );

  ctx.fillStyle = color;
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = gridSize * 0.028;

  if (weaponType === 'hammer') {
    ctx.beginPath();
    ctx.rect(-gridSize * 0.2, -gridSize * 0.34, gridSize * 0.4, gridSize * 0.16);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'sword') {
    ctx.beginPath();
    ctx.moveTo(0, -gridSize * 0.42);
    ctx.lineTo(gridSize * 0.105, -gridSize * 0.06);
    ctx.lineTo(0, gridSize * 0.03);
    ctx.lineTo(-gridSize * 0.105, -gridSize * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-gridSize * 0.18, gridSize * 0.05);
    ctx.lineTo(gridSize * 0.18, gridSize * 0.05);
    ctx.stroke();
  } else if (weaponType === 'spear') {
    ctx.beginPath();
    ctx.moveTo(0, -gridSize * 0.48);
    ctx.lineTo(gridSize * 0.14, -gridSize * 0.29);
    ctx.lineTo(0, -gridSize * 0.2);
    ctx.lineTo(-gridSize * 0.14, -gridSize * 0.29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'axe') {
    ctx.beginPath();
    ctx.moveTo(0, -gridSize * 0.26);
    ctx.quadraticCurveTo(gridSize * 0.25, -gridSize * 0.34, gridSize * 0.21, -gridSize * 0.08);
    ctx.quadraticCurveTo(gridSize * 0.12, -gridSize * 0.15, 0, -gridSize * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -gridSize * 0.26);
    ctx.quadraticCurveTo(-gridSize * 0.24, -gridSize * 0.32, -gridSize * 0.18, -gridSize * 0.09);
    ctx.quadraticCurveTo(-gridSize * 0.1, -gridSize * 0.15, 0, -gridSize * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -gridSize * 0.27, gridSize * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = secondaryColor;
  ctx.beginPath();
  ctx.arc(0, gridSize * 0.25, gridSize * 0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
};

const drawFantasyTargetWheel = (ctx, centerX, centerY, radius, { allied = false, hovered = false, selected = false } = {}) => {
  const rotation = (Date.now() / 1800) % (Math.PI * 2);
  const particleCount = 12;
  const orbitRadius = radius + (selected ? 4 : 2);
  const palette = allied
    ? {
        ring: 'rgba(91, 169, 111, 0.9)',
        accent: [201, 226, 173],
        mote: [55, 133, 78]
      }
    : {
        ring: 'rgba(217, 164, 65, 0.9)',
        accent: [224, 178, 82],
        mote: [143, 47, 35]
      };

  ctx.save();
  ctx.translate(centerX, centerY);

  // A faint ink-like circle grounds the motes without reading as a crosshair.
  ctx.beginPath();
  ctx.arc(0, 0, radius - 1, 0, Math.PI * 2);
  ctx.strokeStyle = selected
    ? palette.ring
    : hovered
      ? palette.ring.replace('0.9', '0.72')
      : palette.ring.replace('0.9', '0.48');
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.stroke();

  ctx.rotate(rotation);
  for (let index = 0; index < particleCount; index++) {
    const angle = (index / particleCount) * Math.PI * 2;
    const shimmer = 0.55 + 0.35 * Math.sin(rotation * 2 + index * 1.7);
    const moteRadius = selected ? 2.8 : hovered ? 2.4 : 1.8;
    const x = Math.cos(angle) * orbitRadius;
    const y = Math.sin(angle) * orbitRadius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 4);
    const particleColor = index % 3 === 0 ? palette.accent : palette.mote;
    ctx.fillStyle = `rgba(${particleColor.join(', ')}, ${shimmer})`;
    ctx.beginPath();
    ctx.moveTo(0, -moteRadius * 1.5);
    ctx.lineTo(moteRadius, 0);
    ctx.lineTo(0, moteRadius * 1.5);
    ctx.lineTo(-moteRadius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
};

const getConditionName = (condition) => {
  if (typeof condition === 'string') return condition.toLowerCase();
  return String(condition?.name || condition?.id || condition?.condition || '').toLowerCase();
};

const isEntityInvisible = (state, entity) => {
  if (entity.conditions?.some(condition => getConditionName(condition) === 'invisible')) return true;
  if (!state.activeEffects) return false;

  const effects = getActiveEffects(state.activeEffects, entity.id) || [];
  return effects.some(effect => (
    effect.spellName === 'Invisibility' ||
    effect.spellName === 'Greater Invisibility' ||
    effect.conditions?.some(condition => getConditionName(condition) === 'invisible')
  ));
};

const drawInvisibleTokenShimmer = (ctx, x, y, tokenSize, gridSize) => {
  const time = Date.now() / 1000;
  const radius = tokenSize * 0.52;

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  for (let echo = 0; echo < 3; echo++) {
    const offsetAngle = time * (echo % 2 ? -0.7 : 0.55) + echo * 2.1;
    const offset = gridSize * (0.012 + echo * 0.012);
    ctx.setLineDash([gridSize * 0.055, gridSize * 0.085]);
    ctx.lineDashOffset = time * gridSize * (echo % 2 ? -0.18 : 0.16);
    ctx.strokeStyle = `rgba(${echo === 0 ? '235, 248, 255' : '147, 197, 253'}, ${0.3 - echo * 0.055})`;
    ctx.lineWidth = Math.max(1, gridSize * 0.018);
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(offsetAngle) * offset,
      y + Math.sin(offsetAngle) * offset,
      radius * (0.96 + echo * 0.055),
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  ctx.setLineDash([]);
  for (let glint = 0; glint < 5; glint++) {
    const angle = time * (0.45 + glint * 0.04) + glint / 5 * Math.PI * 2;
    const pulse = 0.35 + Math.sin(time * 3 + glint * 1.7) * 0.25;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    ctx.fillStyle = `rgba(235, 248, 255, ${Math.max(0.08, pulse)})`;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1, gridSize * 0.018), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
};

export const drawToken = (ctx, state, entity, gridOffsetX, gridOffsetY, gridSize, isSelected, loadedImages, frameRotation, animationManager, opacity = 1.0) => {
  // Get size information for the entity
  const sizeScale = entity.sizeScale || getSizeScale(entity.size) || 1.0;
  const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);

  // Handle Movement Animation Interpolation
  let renderGridX = entity.gridX;
  let renderGridY = entity.gridY;
  let animationScaleModifier = 1.0;
  let animationOpacityModifier = 1.0;

  if (entity.movementAnimation) {
    const { fromX, fromY, toX, toY, startTime, duration, style } = entity.movementAnimation;
    const elapsed = Date.now() - startTime;

    if (elapsed < duration) {
      const progress = elapsed / duration;

      const dx = toX - fromX;
      const dy = toY - fromY;

      switch (style) {
        case 'slide': {
          // Ease-in-out cubic
          const ease = progress < 0.5 ? 4 * Math.pow(progress, 3) : 1 - Math.pow(-2 * progress + 2, 3) / 2;
          renderGridX = fromX + dx * ease;
          renderGridY = fromY + dy * ease;
          break;
        }
        case 'stalking': {
          // Ease-in-out plus low opacity
          const ease = progress < 0.5 ? 4 * Math.pow(progress, 3) : 1 - Math.pow(-2 * progress + 2, 3) / 2;
          renderGridX = fromX + dx * ease;
          renderGridY = fromY + dy * ease;
          animationOpacityModifier = 0.4;
          break;
        }
        case 'hop': {
          // Linear X/Y
          renderGridX = fromX + dx * progress;
          renderGridY = fromY + dy * progress;
          // Arc Scale (Hop effect)
          animationScaleModifier = 1 + Math.sin(progress * Math.PI) * 0.4;
          break;
        }
        case 'leap': {
          // Linear X/Y
          renderGridX = fromX + dx * progress;
          renderGridY = fromY + dy * progress;
          // High Arc Scale (Leap effect)
          animationScaleModifier = 1 + Math.sin(progress * Math.PI) * 1.0;
          break;
        }
        case 'scurry': {
          // Fast linear with perpendicular wiggle
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const perpX = -dy / dist;
          const perpY = dx / dist;
          const wiggle = Math.sin(progress * Math.PI * 8) * 0.15;

          renderGridX = fromX + dx * progress + perpX * wiggle;
          renderGridY = fromY + dy * progress + perpY * wiggle;
          break;
        }
        case 'marching': {
          // Linear with vertical bobbing (relative to screen Y)
          const bob = Math.abs(Math.sin(progress * Math.PI * 6)) * 0.15;
          renderGridX = fromX + dx * progress;
          renderGridY = fromY + dy * progress - bob;
          break;
        }
        case 'ethereal': {
          // Linear with low opacity
          renderGridX = fromX + dx * progress;
          renderGridY = fromY + dy * progress;
          animationOpacityModifier = 0.5;
          break;
        }
        case 'burrow': {
          // Sink down, move invisibly, pop up
          if (progress < 0.2) {
            renderGridX = fromX;
            renderGridY = fromY;
            animationScaleModifier = 1 - (progress / 0.2);
          } else if (progress < 0.8) {
            const moveProg = (progress - 0.2) / 0.6;
            renderGridX = fromX + dx * moveProg;
            renderGridY = fromY + dy * moveProg;
            animationScaleModifier = 0;
          } else {
            renderGridX = toX;
            renderGridY = toY;
            animationScaleModifier = (progress - 0.8) / 0.2;
          }
          break;
        }
        case 'teleport': {
          // Stay at original for first half, flash, then appear at end
          renderGridX = progress < 0.5 ? fromX : toX;
          renderGridY = progress < 0.5 ? fromY : toY;
          animationOpacityModifier = progress < 0.5 ? 1 - (progress * 2) : (progress - 0.5) * 2;
          break;
        }
        default: {
          renderGridX = fromX + dx * progress;
          renderGridY = fromY + dy * progress;
        }
      }

      // Request another frame since we are animating
      // The main GameBoard animation loop will pick this up automatically
    } else {
      // Animation complete, clean up is handled lazily by just ignoring expired animations
    }
  }

  // Calculate token position based on size (center of occupied space)
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // For multi-square creatures, position at center of occupied space
  let x = gridOffsetX + renderGridX * gridSize + (occupationWidth * gridSize) / 2;
  let y = gridOffsetY + renderGridY * gridSize + (occupationHeight * gridSize) / 2;

  // Check if entity is dying or dead for visual filters
  const isDying = isEntityDying(entity);
  const isDead = isEntityDead(entity);
  const isInvisible = !isDead && isEntityInvisible(state, entity);

  // Determine if ring should be drawn for sizing calculation
  const isPlayer = entity.isPlayer;
  const enemyRingDisplay = state.settings.enemyRingDisplay || 'red';
  const playerRingDisplay = state.settings.playerRingDisplay || 'colored';

  let shouldDrawRing = false;
  if (isPlayer) {
    shouldDrawRing = playerRingDisplay !== 'none';
  } else {
    shouldDrawRing = enemyRingDisplay !== 'none';
  }

  // Apply size-based scaling to token
  const baseTokenSize = shouldDrawRing ? gridSize * 0.85 : gridSize * 0.94;
  const tokenSize = baseTokenSize * sizeScale * animationScaleModifier;

  // Apply shake effect from animations
  if (animationManager) {
    const shake = animationManager.getTokenShake(entity.gridX, entity.gridY);
    x += shake.x;
    y += shake.y;

    // Apply pushback effect from animations
    const pushback = animationManager.getTokenPushback(entity.gridX, entity.gridY);
    x += pushback.x;
    y += pushback.y;
  }

  const isActiveTurn = state.combatState === 'active' &&
    state.turnOrder?.[state.currentTurnIndex]?.id === entity.id;
  const shouldRotate = isSelected || isActiveTurn;
  const isHighlighted = state.highlightedEntity === entity.id;

  // Draw active turn indicator - pulsing glow ring
  if (isActiveTurn) {
    const time = Date.now() / 400;
    const pulse = Math.sin(time) * 0.4 + 0.6;
    const pulseSize = Math.sin(time * 0.8) * 4 + 6;

    // Outer glow ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2 + 10 + pulseSize, 0, Math.PI * 2);
    const glowGradient = ctx.createRadialGradient(
      x, y, tokenSize / 2 + 5,
      x, y, tokenSize / 2 + 18 + pulseSize
    );
    const isPlayerTurn = entity.isPlayer;
    const turnColor = isPlayerTurn ? '#00FF88' : '#FF4444'; // Green for players, red for enemies
    glowGradient.addColorStop(0, `${turnColor}${Math.floor(pulse * 180).toString(16).padStart(2, '0')}`);
    glowGradient.addColorStop(0.5, `${turnColor}${Math.floor(pulse * 100).toString(16).padStart(2, '0')}`);
    glowGradient.addColorStop(1, `${turnColor}00`);
    ctx.fillStyle = glowGradient;
    ctx.fill();

    // Animated ring
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2 + 8, 0, Math.PI * 2);
    ctx.strokeStyle = turnColor;
    ctx.lineWidth = 3 / state.zoomScale;
    ctx.globalAlpha = pulse;
    ctx.shadowColor = turnColor;
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // Rotating dashes effect
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2 + 12, 0, Math.PI * 2);
    ctx.strokeStyle = turnColor;
    ctx.lineWidth = 2 / state.zoomScale;
    ctx.setLineDash([8, 12]);
    ctx.lineDashOffset = -(Date.now() / 50) % 20; // Animated dash rotation
    ctx.globalAlpha = pulse * 0.7;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Check if entity is dominated/charmed (under player control)
  const isDominated = state.dominatedCreatures?.[entity.id] ||
    entity.conditions?.includes('charmed') ||
    entity.conditions?.includes('dominated');

  ctx.save();

  // Apply opacity for ghost tokens and animations
  const invisibleOpacity = isInvisible ? (isSelected ? 0.28 : 0.18) : 1;
  const finalOpacity = opacity * animationOpacityModifier * invisibleOpacity;
  if (finalOpacity < 1.0) {
    ctx.globalAlpha = finalOpacity;
  }

  // Draw highlight effect if entity is highlighted
  if (isHighlighted) {
    const time = Date.now() / 200;
    const pulseSize = Math.sin(time) * 8 + 15; // Increased pulse size

    ctx.shadowColor = entity.themeColor;
    ctx.shadowBlur = 30 + pulseSize;
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2 + pulseSize, 0, Math.PI * 2);
    ctx.strokeStyle = entity.themeColor;
    ctx.lineWidth = 6 / state.zoomScale; // Thicker line
    ctx.stroke();

    // Add inner glow
    ctx.fillStyle = hexToRgba(entity.themeColor, 0.3);
    ctx.fill();

    ctx.shadowBlur = 0;
  }

  if (entity.isSpectralWeapon || entity.special === 'spectralWeapon') {
    const activeStrike = state.activeAttackAnimation;
    const attackingWeapon = activeStrike?.attacker;
    const hideIdleWeapon = Boolean(
      activeStrike?.active &&
      attackingWeapon?.id === entity.id &&
      (
        activeStrike.attackType === 'spiritualWeapon' ||
        attackingWeapon.isSpectralWeapon ||
        attackingWeapon.special === 'spectralWeapon'
      )
    );
    drawSpiritualWeaponToken(
      ctx,
      entity,
      x,
      y,
      tokenSize,
      gridSize,
      finalOpacity,
      state.battlemapRotation === 180,
      hideIdleWeapon
    );
    ctx.restore();
    return;
  }

  // Get portrait image with fallback for monsters
  const portraitPath = entity.portraitPath || entity.image || entity.tokenPath;
  let portraitImg = loadedImages[portraitPath];

  // If no portrait path, try to construct monster token path
  if (!portraitImg && !entity.isPlayer && entity.name) {
    const monsterTokenPath = `/assets/monsters/images/MM/tokens/${entity.name}.webp`;
    portraitImg = loadedImages[monsterTokenPath];

    // Also try common variations
    if (!portraitImg) {
      const variations = [
        `${entity.name} Boss`,
        `Winged ${entity.name}`,
        `${entity.name} Chief`,
        `Hobgoblin`
      ];
      for (const variation of variations) {
        const altPath = `/assets/monsters/images/MM/tokens/${variation}.webp`;
        portraitImg = loadedImages[altPath];
        if (portraitImg) break;
      }
    }
  }
  const frameImg = loadedImages[entity.framePath];
  const rotation = (entity.rotation || 0) * (Math.PI / 180);

  ctx.save();
  // Apply rotation if needed
  if (rotation !== 0) {
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.translate(-x, -y);
  }

  if (portraitImg) {
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.drawImage(
      portraitImg,
      x - tokenSize / 2,
      y - tokenSize / 2,
      tokenSize,
      tokenSize
    );

    // Apply sepia filter for dying tokens (0 HP with death saves to roll)
    if (isDying) {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = 'hsl(30, 60%, 50%)'; // Sepia tone
      ctx.fillRect(x - tokenSize / 2, y - tokenSize / 2, tokenSize, tokenSize);
      ctx.globalCompositeOperation = 'source-over';

      // Add sepia color overlay
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = 'rgba(112, 66, 20, 0.4)'; // Sepia brown
      ctx.fillRect(x - tokenSize / 2, y - tokenSize / 2, tokenSize, tokenSize);
      ctx.globalCompositeOperation = 'source-over';
    }
    // Apply grayscale filter for dead tokens
    else if (isDead) {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = 'hsl(0, 0%, 50%)'; // Grayscale
      ctx.fillRect(x - tokenSize / 2, y - tokenSize / 2, tokenSize, tokenSize);
      ctx.globalCompositeOperation = 'source-over';

      // Darken slightly to indicate death
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(100, 100, 100, 0.5)';
      ctx.fillRect(x - tokenSize / 2, y - tokenSize / 2, tokenSize, tokenSize);
      ctx.globalCompositeOperation = 'source-over';
    }
  } else {
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2, 0, Math.PI * 2);
    // Apply color modification for dying/dead tokens without portraits
    if (isDying) {
      // Sepia-tinted version of theme color
      ctx.fillStyle = 'rgba(112, 66, 20, 0.8)';
    } else if (isDead) {
      // Grayscale version
      ctx.fillStyle = 'rgba(80, 80, 80, 0.8)';
    } else {
      ctx.fillStyle = entity.themeColor;
    }
    ctx.fill();
  }

  ctx.restore();

  if (frameImg) {
    const frameSize = tokenSize + 8;
    const finalRotation = ((rotation * 180 / Math.PI) + (shouldRotate ? frameRotation : 0)) * (Math.PI / 180);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(finalRotation);
    ctx.drawImage(
      frameImg,
      -frameSize / 2,
      -frameSize / 2,
      frameSize,
      frameSize
    );
    ctx.restore();
  } else {
    // Apply token ring display settings
    const isPlayer = entity.isPlayer;
    const enemyRingDisplay = state.settings.enemyRingDisplay || 'red';
    const playerRingDisplay = state.settings.playerRingDisplay || 'colored';

    let shouldDrawRing = false;
    let ringColor = entity.themeColor;

    if (isPlayer) {
      shouldDrawRing = playerRingDisplay !== 'none';
      if (playerRingDisplay === 'colored') {
        ringColor = entity.themeColor;
      }
    } else {
      // Enemy/monster
      shouldDrawRing = enemyRingDisplay !== 'none';
      if (enemyRingDisplay === 'red') {
        ringColor = '#FF0000'; // Red color for enemies
      } else if (enemyRingDisplay === 'colored') {
        ringColor = entity.themeColor;
      }
    }

    // Only draw ring if enabled - no outline when disabled to save space
    if (shouldDrawRing) {
      ctx.beginPath();
      ctx.arc(x, y, tokenSize / 2 + 2, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3 / state.zoomScale;
      ctx.stroke();
    }
  }

  if (isInvisible) {
    drawInvisibleTokenShimmer(ctx, x, y, tokenSize, gridSize);
  }

  ctx.restore();
};

export const drawDraggingCharacter = (ctx, state, draggedCharacter, dragCurrentPos, loadedImages, frameRotation, animationManager, isDragOutsideRange = false, ghostTrail = []) => {
  if (!draggedCharacter || !dragCurrentPos) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const x = dragCurrentPos.worldX;
  const y = dragCurrentPos.worldY;

  // Apply tactile drag styles
  const playerDragStyle = state.settings.playerDragStyle || 'classic';
  let scaleMultiplier = 1.0;
  let shadowConfig = null;

  if (playerDragStyle === 'lift') {
    scaleMultiplier = 1.15;
    shadowConfig = { color: 'rgba(0,0,0,0.6)', blur: 25, offsetX: 12, offsetY: 18 };
  } else if (playerDragStyle === 'spring') {
    scaleMultiplier = 1.05;
    shadowConfig = { color: 'rgba(0,0,0,0.4)', blur: 15, offsetX: 5, offsetY: 10 };
  } else if (playerDragStyle === 'heavy') {
    scaleMultiplier = 1.02;
    shadowConfig = { color: 'rgba(0,0,0,0.8)', blur: 20, offsetX: 2, offsetY: 4 };
  } else if (playerDragStyle === 'inertia') {
    scaleMultiplier = 1.0;
    shadowConfig = { color: 'rgba(0,0,0,0.3)', blur: 10, offsetX: 0, offsetY: 3 };
  }

  // Get size information for the dragged character
  const sizeScale = draggedCharacter.sizeScale || getSizeScale(draggedCharacter.size) || 1.0;

  // Determine if ring should be drawn for sizing calculation
  const isPlayer = draggedCharacter.isPlayer;
  const enemyRingDisplay = state.settings.enemyRingDisplay || 'red';
  const playerRingDisplay = state.settings.playerRingDisplay || 'colored';

  let shouldDrawRing = false;
  if (isPlayer) {
    shouldDrawRing = playerRingDisplay !== 'none';
  } else {
    shouldDrawRing = enemyRingDisplay !== 'none';
  }

  // Apply size-based scaling to token
  const baseTokenSize = shouldDrawRing ? gridSize * 0.85 : gridSize * 0.94;
  const tokenSize = baseTokenSize * sizeScale * scaleMultiplier;

  // Draw Ghost Trail if applicable
  if (playerDragStyle === 'ghost' && ghostTrail && ghostTrail.length > 0) {
    const now = Date.now();
    ghostTrail.forEach((point) => {
      const age = now - point.timestamp;
      const progress = 1 - (age / 600); // Fades out over 600ms
      if (progress > 0) {
        ctx.beginPath();
        ctx.arc(point.worldX, point.worldY, tokenSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = draggedCharacter.themeColor || '#888';
        ctx.globalAlpha = Math.max(0, progress * 0.5); // Max opacity 50%
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1.0; // Reset
  }

  ctx.globalAlpha = playerDragStyle === 'classic' ? 0.7 : 0.9;

  if (shadowConfig) {
    ctx.shadowColor = shadowConfig.color;
    ctx.shadowBlur = shadowConfig.blur;
    ctx.shadowOffsetX = shadowConfig.offsetX / zoomScale; // Scale shadows with zoom
    ctx.shadowOffsetY = shadowConfig.offsetY / zoomScale;
  }

  // Get portrait image with fallback for monsters
  let portraitImg = loadedImages[draggedCharacter.portraitPath];

  // If no portrait path, try to construct monster token path
  if (!portraitImg && !draggedCharacter.isPlayer && draggedCharacter.name) {
    const monsterTokenPath = `/assets/monsters/images/MM/tokens/${draggedCharacter.name}.webp`;
    portraitImg = loadedImages[monsterTokenPath];

    // Also try common variations
    if (!portraitImg) {
      const variations = [
        `${draggedCharacter.name} Boss`,
        `Winged ${draggedCharacter.name}`,
        `${draggedCharacter.name} Chief`,
        `Hobgoblin`
      ];
      for (const variation of variations) {
        const altPath = `/assets/monsters/images/MM/tokens/${variation}.webp`;
        portraitImg = loadedImages[altPath];
        if (portraitImg) break;
      }
    }
  }
  const frameImg = loadedImages[draggedCharacter.framePath];

  if (portraitImg) {
    const rotation = (draggedCharacter.rotation || 0) * (Math.PI / 180);
    ctx.save();
    if (rotation !== 0) {
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.translate(-x, -y);
    }
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.drawImage(
      portraitImg,
      x - tokenSize / 2,
      y - tokenSize / 2,
      tokenSize,
      tokenSize
    );
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = draggedCharacter.themeColor;
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.shadowColor = 'transparent'; // Reset shadow

  if (frameImg) {
    ctx.globalAlpha = playerDragStyle === 'classic' ? 0.7 : 0.9;
    const frameSize = tokenSize + 8;
    const rotation = (draggedCharacter.rotation || 0) * (Math.PI / 180);
    const finalRotation = (rotation + (frameRotation * Math.PI / 180));

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(finalRotation);
    ctx.drawImage(
      frameImg,
      -frameSize / 2,
      -frameSize / 2,
      frameSize,
      frameSize
    );
    ctx.restore();
    ctx.globalAlpha = 1;
  } else {
    // Apply token ring display settings to dragged character
    const isPlayer = draggedCharacter.isPlayer;
    const enemyRingDisplay = state.settings.enemyRingDisplay || 'red';
    const playerRingDisplay = state.settings.playerRingDisplay || 'colored';

    let shouldDrawRing = false;
    let ringColor = draggedCharacter.themeColor;

    if (isPlayer) {
      shouldDrawRing = playerRingDisplay !== 'none';
      if (playerRingDisplay === 'colored') {
        ringColor = draggedCharacter.themeColor;
      }
    } else {
      // Enemy/monster
      shouldDrawRing = enemyRingDisplay !== 'none';
      if (enemyRingDisplay === 'red') {
        ringColor = '#FF0000'; // Red color for enemies
      } else if (enemyRingDisplay === 'colored') {
        ringColor = draggedCharacter.themeColor;
      }
    }

    // Only draw ring if enabled
    if (shouldDrawRing) {
      ctx.beginPath();
      ctx.arc(x, y, tokenSize / 2 + 2, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3 / zoomScale;
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.arc(x, y, tokenSize / 2 + 6, 0, Math.PI * 2);
  ctx.strokeStyle = isDragOutsideRange ? '#FF0000' : '#FFFFFF';
  ctx.lineWidth = 3 / zoomScale;
  ctx.stroke();

  // Draw red cross when outside movement range during combat
  if (isDragOutsideRange) {
    const crossSize = tokenSize * 0.6;
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 4 / zoomScale;
    ctx.lineCap = 'round';

    // Draw X
    ctx.beginPath();
    ctx.moveTo(x - crossSize / 2, y - crossSize / 2);
    ctx.lineTo(x + crossSize / 2, y + crossSize / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + crossSize / 2, y - crossSize / 2);
    ctx.lineTo(x - crossSize / 2, y + crossSize / 2);
    ctx.stroke();
  }

  ctx.restore();
};

export const drawDragRuler = (ctx, state, canvasRef, dragStartPos, dragCurrentPos, draggedCharacter) => {
  if (!dragStartPos || !dragCurrentPos || !draggedCharacter) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  let offsetX = gridOffsetX;
  let offsetY = gridOffsetY;

  const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
  const canvas = canvasRef.current;

  const startGridX = Math.floor((dragStartPos.worldX - offsetX) / gridSize);
  const startGridY = Math.floor((dragStartPos.worldY - offsetY) / gridSize);
  const currentGridX = Math.floor((dragCurrentPos.worldX - offsetX) / gridSize);
  const currentGridY = Math.floor((dragCurrentPos.worldY - offsetY) / gridSize);

  const startX = offsetX + startGridX * gridSize + gridSize / 2;
  const startY = offsetY + startGridY * gridSize + gridSize / 2;

  // Determine if ring should be drawn for sizing calculation
  const isPlayer = draggedCharacter.isPlayer;
  const enemyRingDisplay = state.settings.enemyRingDisplay || 'red';
  const playerRingDisplay = state.settings.playerRingDisplay || 'colored';

  let shouldDrawRing = false;
  if (isPlayer) {
    shouldDrawRing = playerRingDisplay !== 'none';
  } else {
    shouldDrawRing = enemyRingDisplay !== 'none';
  }

  // Make token 10% larger when ring is disabled to compensate for missing ring size
  const tokenSize = shouldDrawRing ? gridSize * 0.85 : gridSize * 0.94;

  ctx.globalAlpha = 0.4;

  // We need loadedImages. I should pass it to this function.
  // For now assuming loadedImages is not available or passed.
  // Ah, I need to pass `loadedImages` to `drawDragRuler`.
  // Let's update signature later. For now, let's just use `draggedCharacter` properties if images not available,
  // or just skip image drawing if not passed.
  // Actually `drawDraggingCharacter` is called separately, so `drawDragRuler` mostly draws the path.
  // But the code also draws the ghost at start.

  // Re-using `drawToken` logic but simplified?
  // The original code draws portrait at start position.

  // I'll skip drawing the start token image here to save complexity, or add `loadedImages` to params.
  // I'll add `loadedImages` to params.

  /*
    const portraitImg = loadedImages[draggedCharacter.portraitPath];
    ...
  */

  // Moving on to path drawing

  // Combine map walls and custom walls for pathfinding
  const allWalls = [
    ...(state.mapWalls || []),
    ...(state.customWalls || [])
  ];

  let validPath;
  try {
    // LAYER 2 OPTIMIZATION: Check cache first
    const now = Date.now();
    const cacheValid = pathfindingCache.lastStartX === startGridX &&
      pathfindingCache.lastStartY === startGridY &&
      pathfindingCache.lastEndX === currentGridX &&
      pathfindingCache.lastEndY === currentGridY;

    // If same grid cells and within throttle window, use cached result
    if (cacheValid && (now - pathfindingCache.lastTimestamp) < pathfindingCache.THROTTLE_MS) {
      validPath = pathfindingCache.isBlocked ? null : pathfindingCache.lastPath;
    } else {
      // LAYER 1 OPTIMIZATION: Quick check if straight-line path is blocked
      // If blocked, skip expensive A* pathfinding entirely
      const isDirectPathBlocked = isStraightLineBlocked(
        startGridX, startGridY,
        currentGridX, currentGridY,
        allWalls,
        gridSize,
        gridOffsetX,
        gridOffsetY,
        state.mapDataDimensions,
        isFreeGrid,
        canvas,
        state.gridConfiguration
      );

      // If direct path is blocked, don't waste time on A* - just show blocked path
      if (isDirectPathBlocked) {
        validPath = null;
        // Update cache
        pathfindingCache.isBlocked = true;
      } else {
        // Calculate straight-line distance to set a reasonable pathfinding limit
        const straightLineDistance = Math.max(
          Math.abs(currentGridX - startGridX),
          Math.abs(currentGridY - startGridY)
        );
        // Allow pathfinding to search up to 2x the straight-line distance, but cap at 20 cells
        const maxPathDistance = Math.min(Math.max(straightLineDistance * 2, 10), 20);

        validPath = findPath(
          startGridX, startGridY,
          currentGridX, currentGridY,
          allWalls,
          maxPathDistance,
          state.gridConfiguration?.gridColumns || state.gridWidth,
          state.gridConfiguration?.gridRows || state.gridHeight,
          gridSize,
          gridOffsetX,
          gridOffsetY,
          state.mapDataDimensions,
          isFreeGrid,
          canvas,
          state.gridConfiguration
        );

        // Update cache
        pathfindingCache.isBlocked = false;
      }

      // Update cache metadata
      pathfindingCache.lastStartX = startGridX;
      pathfindingCache.lastStartY = startGridY;
      pathfindingCache.lastEndX = currentGridX;
      pathfindingCache.lastEndY = currentGridY;
      pathfindingCache.lastPath = validPath;
      pathfindingCache.lastTimestamp = now;
    }
  } catch (error) {
    console.error('Error in pathfinding during drag ruler display:', error);
    validPath = null;
  }

  const isPathBlocked = !validPath;
  const path = validPath || calculateGridPath(
    startGridX, startGridY,
    currentGridX, currentGridY,
    allWalls,
    state.gridConfiguration?.gridColumns || state.gridWidth,
    state.gridConfiguration?.gridRows || state.gridHeight,
    gridSize,
    gridOffsetX,
    gridOffsetY,
    state.mapDataDimensions,
    isFreeGrid,
    canvas,
    state.gridConfiguration
  );

  const distance = calculatePathDistance(path);
  const distanceText = formatDistance(distance, state.settings.dragRulerUnit);

  const rulerColor = isPathBlocked ? '#ff0000' : draggedCharacter.themeColor;
  const rgbaColor = hexToRgba(rulerColor, 0.3);

  if (state.settings.dragRulerStyle === 'tint') {
    ctx.fillStyle = rgbaColor;
    path.forEach(cell => {
      const cellX = offsetX + cell.gridX * gridSize;
      const cellY = offsetY + cell.gridY * gridSize;
      ctx.fillRect(cellX, cellY, gridSize, gridSize);
    });
  } else {
    ctx.strokeStyle = rulerColor;
    ctx.lineWidth = 4 / zoomScale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isPathBlocked) {
      ctx.setLineDash([10, 5]);
    }

    ctx.beginPath();
    const lineStartX = offsetX + path[0].gridX * gridSize + gridSize / 2;
    const lineStartY = offsetY + path[0].gridY * gridSize + gridSize / 2;
    ctx.moveTo(lineStartX, lineStartY);

    for (let i = 1; i < path.length; i++) {
      const x = offsetX + path[i].gridX * gridSize + gridSize / 2;
      const y = offsetY + path[i].gridY * gridSize + gridSize / 2;
      ctx.lineTo(x, y);
    }

    ctx.stroke();

    if (isPathBlocked) {
      ctx.setLineDash([]);
    }
  }

  ctx.font = '16px Arial';
  ctx.fillStyle = rulerColor;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 3 / zoomScale;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const displayMode = state.settings.dragRulerDistanceDisplay;

  if (displayMode === 'original' || displayMode === 'both') {
    const textX = offsetX + startGridX * gridSize + gridSize / 2;
    const textY = offsetY + startGridY * gridSize - 20;
    ctx.strokeText(distanceText, textX, textY);
    ctx.fillText(distanceText, textX, textY);
  }

  if (displayMode === 'new' || displayMode === 'both') {
    const textX = offsetX + currentGridX * gridSize + gridSize / 2;
    const textY = offsetY + currentGridY * gridSize - 20;
    ctx.strokeText(distanceText, textX, textY);
    ctx.fillText(distanceText, textX, textY);
  }

  if (displayMode === 'middle') {
    const midpoint = getPathMidpoint(path);
    if (midpoint) {
      const textX = offsetX + midpoint.gridX * gridSize + gridSize / 2;
      const textY = offsetY + midpoint.gridY * gridSize + gridSize / 2;
      ctx.strokeText(distanceText, textX, textY);
      ctx.fillText(distanceText, textX, textY);
    }
  }

  ctx.restore();
};

export const drawHoveredCell = (ctx, state, canvasRef, cell) => {
  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = parseFloat(state.gridConfiguration?.gridCellSize || state.gridSize || 50);
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  /*
    Reverting to standard ctx.scale to match drawToken logic which is confirmed working.
    Using lineWidth adjustment to handle visual scaling.
  */
  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const effectiveOffsetX = gridOffsetX;
  const effectiveOffsetY = gridOffsetY;

  const x = effectiveOffsetX + cell.x * gridSize;
  const y = effectiveOffsetY + cell.y * gridSize;

  ctx.strokeStyle = state.selectedChar ? state.selectedChar.themeColor : '#FFFFFF';
  ctx.lineWidth = 2 / zoomScale; // Adjusted for zoom to stay thin
  ctx.strokeRect(x, y, gridSize, gridSize);

  ctx.restore();
};

// Internal: actually paint fog into a context that already has the DPR transform
// applied as its base (matching how the main canvas is set up). This is the
// original drawFogOfWar body, separated so it can be called for either the live
// canvas or an offscreen cache canvas.
const paintFogInto = (ctx, state, explorationCanvasRef) => {
  const { zoomScale, panOffsetX, panOffsetY, gridOffsetX, gridOffsetY, gridConfiguration } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;

  const isGm = state.networkState?.role === 'gamemaster';
  const baseFogAlpha = isGm ? 0.2 : 1.0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  let offsetX = gridOffsetX || 0;
  let offsetY = gridOffsetY || 0;

  // Fog is a viewport layer. Reveal shapes remain in world/grid coordinates,
  // but the base darkness must cover the canvas even when map metadata,
  // letterboxing, pan, or zoom place part of the map outside its old bounds.
  const dpr = getCanvasPixelRatio(ctx.canvas);
  const safeZoom = zoomScale || 1;
  const viewportFogX = -panOffsetX / safeZoom;
  const viewportFogY = -panOffsetY / safeZoom;
  const viewportFogWidth = (ctx.canvas.width / dpr) / safeZoom;
  const viewportFogHeight = (ctx.canvas.height / dpr) / safeZoom;
  const fillViewportFog = () => {
    ctx.fillRect(viewportFogX, viewportFogY, viewportFogWidth, viewportFogHeight);
  };

  if ((state.visionSystem === 'polygon' || state.visionSystem === 'realtime_vision') && state.visionPolygons.length > 0) {
    const explorationMode = state.settings.fogExplorationMode || 'reset';

    if (explorationMode === 'reset') {
      // Standard fog rendering - only show current vision
      ctx.fillStyle = `rgba(0, 0, 0, ${baseFogAlpha})`;
      ctx.save();

      fillViewportFog();

      // Set composite operation to remove fog where vision exists
      ctx.globalCompositeOperation = 'destination-out';

      // Draw all vision polygons to "cut out" the fog
      state.visionPolygons.forEach(polygon => {
        if (polygon && polygon.length > 2) {
          ctx.beginPath();
          ctx.moveTo(polygon[0].x, polygon[0].y);
          for (let i = 1; i < polygon.length; i++) {
            ctx.lineTo(polygon[i].x, polygon[i].y);
          }
          ctx.closePath();
          ctx.fill();
        }
      });
      ctx.restore();
    } else {
      // Visible or Dim mode: use canvas-based exploration memory
      if (!explorationCanvasRef.current) return;

      const expCanvas = explorationCanvasRef.current;

      if (explorationMode === 'visible') {
        // Stay Visible: show full fog, cut out explored canvas areas
        ctx.fillStyle = `rgba(0, 0, 0, ${baseFogAlpha})`;
        fillViewportFog();

        // Cut out explored areas using the exploration canvas
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(expCanvas, 0, 0);
      } else if (explorationMode === 'dim') {
        // Dim mode: Full fog on unexplored, dimmed on explored, clear on current vision
        const dimOpacity = state.settings.fogDimmedOpacity || 70;
        const dimAlpha = dimOpacity / 100;

        // Step 1: Draw full black fog everywhere (covering the whole map image)
        ctx.fillStyle = `rgba(0, 0, 0, ${baseFogAlpha})`;
        fillViewportFog();

        // Step 2: Cut out current vision completely
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        state.visionPolygons.forEach(polygon => {
          if (polygon && polygon.length > 2) {
            ctx.beginPath();
            ctx.moveTo(polygon[0].x, polygon[0].y);
            for (let i = 1; i < polygon.length; i++) {
              ctx.lineTo(polygon[i].x, polygon[i].y);
            }
            ctx.closePath();
            ctx.fill();
          }
        });
        ctx.restore();

        // Step 3: Partially remove fog from explored areas
        const removeAlpha = 1.0 - dimAlpha;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = removeAlpha;
        ctx.drawImage(explorationCanvasRef.current, 0, 0);
        ctx.restore();
      }
    }
  } else if (state.visionSystem === 'shadowcast' && state.visibleCells) {
    const explorationMode = state.settings.fogExplorationMode || 'reset';
    const exploredCells = state.exploredCells || new Set();

    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${baseFogAlpha})`;
    fillViewportFog();

    if (explorationMode === 'reset') {
      // Reset mode: only show current vision
      ctx.globalCompositeOperation = 'destination-out';
      state.visibleCells.forEach(cellKey => {
        const [x, y] = cellKey.split(',').map(Number);
        // Use a tiny overlap to prevent "darkened lines" from sub-pixel gaps between cells
        const cellX = offsetX + x * gridSize - 0.25;
        const cellY = offsetY + y * gridSize - 0.25;
        ctx.fillRect(cellX, cellY, gridSize + 0.5, gridSize + 0.5);
      });
    } else if (explorationMode === 'visible') {
      // Stay visible: cut out all explored cells
      ctx.globalCompositeOperation = 'destination-out';
      exploredCells.forEach(cellKey => {
        const [x, y] = cellKey.split(',').map(Number);
        const cellX = offsetX + x * gridSize - 0.25;
        const cellY = offsetY + y * gridSize - 0.25;
        ctx.fillRect(cellX, cellY, gridSize + 0.5, gridSize + 0.5);
      });
    } else if (explorationMode === 'dim') {
      // Dim mode: clear vision on current cells, dimmed on explored
      const dimOpacity = state.settings.fogDimmedOpacity || 70;
      const dimAlpha = dimOpacity / 100;
      const removeAlpha = 1.0 - dimAlpha;

      // 1. Cut out current vision completely
      ctx.globalCompositeOperation = 'destination-out';
      state.visibleCells.forEach(cellKey => {
        const [x, y] = cellKey.split(',').map(Number);
        const cellX = offsetX + x * gridSize - 0.25;
        const cellY = offsetY + y * gridSize - 0.25;
        ctx.fillRect(cellX, cellY, gridSize + 0.5, gridSize + 0.5);
      });

      // 2. Cut out explored cells partially (to leave them dimmed)
      ctx.globalAlpha = removeAlpha;
      exploredCells.forEach(cellKey => {
        const [x, y] = cellKey.split(',').map(Number);
        const cellX = offsetX + x * gridSize - 0.25;
        const cellY = offsetY + y * gridSize - 0.25;
        // Skip current visible cells as they are already 100% cut out
        if (!state.visibleCells.has(cellKey)) {
          ctx.fillRect(cellX, cellY, gridSize + 0.5, gridSize + 0.5);
        }
      });
    }
    ctx.restore();
  } else {
    // Polygon/realtime vision has no cells to fall back on. Keep the board
    // hidden until a vision source is available instead of revealing it all.
    ctx.fillStyle = `rgba(0, 0, 0, ${baseFogAlpha})`;
    fillViewportFog();
  }

  ctx.restore();
};

// Public: cached fog renderer.
//
// Fog of war is expensive to redraw every frame (full-map fillRect plus a
// destination-out pass for every vision polygon / visible cell). The result
// only changes when one of a small number of inputs changes — vision data,
// pan/zoom, exploration mode, map geometry, etc. This wrapper paints the fog
// into an offscreen canvas once per change and then composites the cached
// result onto the live canvas with a single drawImage on every other frame.
//
// Backwards compatible: if no fogCacheRef is provided, the original (uncached)
// path is used.
export const drawFogOfWar = (ctx, state, canvasRef, explorationCanvasRef, fogCacheRef) => {
  if (!fogCacheRef) {
    paintFogInto(ctx, state, explorationCanvasRef);
    return;
  }

  const mainCanvas = canvasRef?.current;
  if (!mainCanvas) {
    paintFogInto(ctx, state, explorationCanvasRef);
    return;
  }

  // Build a cheap signature describing every input that affects fog output.
  // Object collections (visionPolygons, visibleCells, exploredCells) are
  // compared by identity — vision recompute paths produce new arrays/sets
  // when contents change, and the exploration canvas is tracked separately
  // by its own version counter (mutated below when its content changes).
  const explorationMode = state.settings?.fogExplorationMode || 'reset';
  const isGm = state.networkState?.role === 'gamemaster';
  const baseFogAlpha = isGm ? 0.2 : 1.0;
  const dimOpacity = state.settings?.fogDimmedOpacity || 70;
  const expCanvas = explorationCanvasRef?.current || null;

  const cache = fogCacheRef.current || (fogCacheRef.current = { canvas: null, sig: null });

  // Ensure the cache canvas matches the live canvas in pixel size. The live
  // canvas pixel buffer is logicalSize * devicePixelRatio; we mirror that so
  // 1 cache pixel == 1 live pixel and compositing requires no scaling.
  if (!cache.canvas) {
    cache.canvas = document.createElement('canvas');
  }
  if (cache.canvas.width !== mainCanvas.width || cache.canvas.height !== mainCanvas.height) {
    cache.canvas.width = mainCanvas.width;
    cache.canvas.height = mainCanvas.height;
    cache.sig = null; // force repaint
  }
  cache.canvas.__vttDevicePixelRatio = getCanvasPixelRatio(mainCanvas);

  const sig = [
    mainCanvas.width,
    mainCanvas.height,
    state.panOffsetX,
    state.panOffsetY,
    state.zoomScale,
    state.gridOffsetX,
    state.gridOffsetY,
    state.gridConfiguration?.gridCellSize,
    state.gridConfiguration?.mapPixelWidth,
    state.gridConfiguration?.mapPixelHeight,
    state.gridConfiguration?.scaleFactorX,
    state.gridConfiguration?.scaleFactorY,
    state.gridConfiguration?.gridColumns,
    state.gridConfiguration?.gridRows,
    state.gridSize,
    state.visionSystem,
    state.visionPolygons,
    state.visibleCells,
    state.exploredCells,
    explorationMode,
    baseFogAlpha,
    dimOpacity,
    // Exploration canvas content can change without its identity changing
    // (the consumer mutates it in place). useFogOfWarLogic bumps a counter
    // on the canvas DOM element when it draws into it; fall back to 0.
    expCanvas ? (expCanvas.__fogVersion || 0) : 0,
  ];

  let dirty = !cache.sig || cache.sig.length !== sig.length;
  if (!dirty) {
    for (let i = 0; i < sig.length; i++) {
      if (cache.sig[i] !== sig[i]) { dirty = true; break; }
    }
  }

  if (dirty) {
    const offCtx = cache.canvas.getContext('2d');
    // Reset to identity and clear the entire pixel buffer.
    offCtx.setTransform(1, 0, 0, 1, 0, 0);
    offCtx.clearRect(0, 0, cache.canvas.width, cache.canvas.height);
    // Apply the same DPR base transform the live ctx uses, so all the
    // logical-pixel coordinates inside paintFogInto land in the same place.
    const dpr = getCanvasPixelRatio(mainCanvas);
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintFogInto(offCtx, state, explorationCanvasRef);
    cache.sig = sig;
  }

  // Composite the cached fog onto the live canvas. Use identity transform so
  // the cached pixels land 1:1 regardless of whatever DPR/world transform the
  // live ctx currently has applied.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cache.canvas, 0, 0);
  ctx.restore();
};

export const drawDummyTokens = (ctx, state, panOffsetX, panOffsetY, zoomScale, loadedImages = {}) => {
  if (!state.dummyTokens || state.dummyTokens.length === 0) return;

  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;

  // Build entity lookup map for bound entities
  const entityMap = {};
  if (state.characters) {
    state.characters.forEach(c => { entityMap[c.id] = c; });
  }
  if (state.enemies) {
    state.enemies.forEach(e => { entityMap[e.id] = e; });
  }

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  state.dummyTokens.forEach(token => {
    if (token.state === 'inactive' || token.activationProgress <= 0) return;

    const centerX = gridOffsetX + token.gridX * gridSize + gridSize / 2;
    const centerY = gridOffsetY + token.gridY * gridSize + gridSize / 2;

    // Draw token ring
    const maxRingRadius = gridSize * 0.4;
    const ringRadius = maxRingRadius * token.activationProgress;
    const ringWidth = 4;

    // Outer glow effect
    if (token.activationProgress > 0.3) {
      const glowRadius = ringRadius + 8;
      const gradient = ctx.createRadialGradient(centerX, centerY, ringRadius, centerX, centerY, glowRadius);
      gradient.addColorStop(0, `${token.color}80`);
      gradient.addColorStop(1, `${token.color}00`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, glowRadius, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Draw bound entity portrait inside the ring
    const boundEntity = token.boundEntityId ? entityMap[token.boundEntityId] : null;
    let portraitDrawn = false;

    if (boundEntity && token.activationProgress > 0.5 && loadedImages) {
      let portraitImg = loadedImages[boundEntity.portraitPath];

      // Try monster token path fallback
      if (!portraitImg && !boundEntity.isPlayer && boundEntity.name) {
        const monsterTokenPath = `/assets/monsters/images/MM/tokens/${boundEntity.name}.webp`;
        portraitImg = loadedImages[monsterTokenPath];
      }

      if (portraitImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, ringRadius - 2, 0, 2 * Math.PI);
        ctx.clip();

        const imgSize = (ringRadius - 2) * 2;
        ctx.globalAlpha = token.activationProgress;
        ctx.drawImage(
          portraitImg,
          centerX - imgSize / 2,
          centerY - imgSize / 2,
          imgSize,
          imgSize
        );
        ctx.globalAlpha = 1;
        ctx.restore();
        portraitDrawn = true;
      }
    }

    // Inner fill with transparency (only if no portrait)
    if (!portraitDrawn && token.activationProgress > 0.5) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, ringRadius, 0, 2 * Math.PI);
      ctx.fillStyle = `${token.color}20`;
      ctx.fill();
    }

    // Main ring (always draw on top)
    ctx.beginPath();
    ctx.arc(centerX, centerY, ringRadius, 0, 2 * Math.PI);
    ctx.strokeStyle = token.color;
    ctx.lineWidth = ringWidth;
    ctx.shadowColor = token.color;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Center dot (only if no portrait)
    if (!portraitDrawn) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4 * token.activationProgress, 0, 2 * Math.PI);
      ctx.fillStyle = token.color;
      ctx.fill();
    }

    // Entity name or priority number above token
    if (token.activationProgress > 0.7) {
      const displayText = boundEntity ? boundEntity.name : token.priority.toString();
      ctx.fillStyle = token.color;
      ctx.font = `bold ${Math.min(14, 16 * token.activationProgress)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 4;
      ctx.fillText(displayText, centerX, centerY - ringRadius - 12);
      ctx.shadowBlur = 0;
    }
  });

  ctx.restore();
};

/**
 * Draw pending AI movement paths for dummy tokens bound to monsters/NPCs.
 * Shows a glowing path from the token's current position to the AI-determined destination,
 * with a pulsing endpoint marker for touch-hold confirmation.
 */
export const drawPendingAIMoves = (ctx, state, panOffsetX, panOffsetY, zoomScale) => {
  const pendingMoves = state.pendingAIMoves;
  if (!pendingMoves || Object.keys(pendingMoves).length === 0) return;

  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const time = Date.now() / 500;

  Object.entries(pendingMoves).forEach(([tokenId, move]) => {
    if (move.confirmed) return;

    // Find the token's current position
    const token = state.dummyTokens?.find(t => t.id === tokenId);
    if (!token) return;

    const startX = gridOffsetX + token.gridX * gridSize + gridSize / 2;
    const startY = gridOffsetY + token.gridY * gridSize + gridSize / 2;
    const endX = gridOffsetX + move.endX * gridSize + gridSize / 2;
    const endY = gridOffsetY + move.endY * gridSize + gridSize / 2;

    // Draw path
    if (move.path && move.path.length > 1) {
      ctx.beginPath();
      const pathStartX = gridOffsetX + move.path[0].gridX * gridSize + gridSize / 2;
      const pathStartY = gridOffsetY + move.path[0].gridY * gridSize + gridSize / 2;
      ctx.moveTo(pathStartX, pathStartY);

      for (let i = 1; i < move.path.length; i++) {
        const px = gridOffsetX + move.path[i].gridX * gridSize + gridSize / 2;
        const py = gridOffsetY + move.path[i].gridY * gridSize + gridSize / 2;
        ctx.lineTo(px, py);
      }

      ctx.strokeStyle = `rgba(255, 100, 50, 0.7)`;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -(Date.now() / 80) % 14;
      ctx.shadowColor = '#FF6432';
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      // Draw waypoint dots
      for (let i = 1; i < move.path.length - 1; i++) {
        const wx = gridOffsetX + move.path[i].gridX * gridSize + gridSize / 2;
        const wy = gridOffsetY + move.path[i].gridY * gridSize + gridSize / 2;
        ctx.beginPath();
        ctx.arc(wx, wy, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 100, 50, 0.8)';
        ctx.fill();
      }
    } else {
      // Simple line from start to end
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = `rgba(255, 100, 50, 0.7)`;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -(Date.now() / 80) % 14;
      ctx.shadowColor = '#FF6432';
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
    }

    // Draw pulsing endpoint marker
    const pulse = Math.sin(time * 2) * 0.3 + 0.7;
    const markerRadius = gridSize * 0.35;

    // Outer glow
    const glowGradient = ctx.createRadialGradient(endX, endY, markerRadius * 0.5, endX, endY, markerRadius + 10);
    glowGradient.addColorStop(0, `rgba(255, 100, 50, ${pulse * 0.4})`);
    glowGradient.addColorStop(1, 'rgba(255, 100, 50, 0)');
    ctx.beginPath();
    ctx.arc(endX, endY, markerRadius + 10, 0, Math.PI * 2);
    ctx.fillStyle = glowGradient;
    ctx.fill();

    // Endpoint ring
    ctx.beginPath();
    ctx.arc(endX, endY, markerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 100, 50, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Arrow icon in center
    ctx.fillStyle = `rgba(255, 100, 50, ${pulse})`;
    ctx.font = `bold ${Math.floor(gridSize * 0.3)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⬇', endX, endY);

    // "Hold to confirm" text
    ctx.fillStyle = `rgba(255, 200, 150, ${pulse * 0.8})`;
    ctx.font = `${Math.max(10, Math.floor(gridSize * 0.18))}px Arial`;
    ctx.fillText('Hold to confirm', endX, endY + markerRadius + 14);
  });

  ctx.restore();
};

/**
 * Draw map zones (spawn zones, no-touch zones)
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 */
export const drawZones = (ctx, state) => {
  const { mapZones, wallDrawingMode, zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  // Only draw zones when in wall drawing mode with debug enabled
  if (!wallDrawingMode?.active || !wallDrawingMode?.debugModeEnabled) return;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Define zone colors
  const zoneColors = {
    monsterSpawn: 'rgba(255, 0, 0, 0.4)',      // Red
    playerSpawn: 'rgba(0, 255, 0, 0.4)',       // Green
    specialA: 'rgba(255, 165, 0, 0.4)',        // Orange
    specialB: 'rgba(255, 255, 0, 0.4)',        // Yellow
    noTouch: 'rgba(128, 128, 128, 0.5)'        // Gray
  };

  const zoneBorderColors = {
    monsterSpawn: 'rgba(255, 0, 0, 0.8)',
    playerSpawn: 'rgba(0, 255, 0, 0.8)',
    specialA: 'rgba(255, 165, 0, 0.8)',
    specialB: 'rgba(255, 255, 0, 0.8)',
    noTouch: 'rgba(100, 100, 100, 0.8)'
  };

  // Draw spawn zone grid cells
  const spawnZoneTypes = ['monsterSpawn', 'playerSpawn', 'specialA', 'specialB'];

  spawnZoneTypes.forEach(zoneType => {
    const zones = mapZones?.[zoneType + 'Zones'] || [];

    zones.forEach(zone => {
      if (zone.gridCells && zone.gridCells.length > 0) {
        // Check for overlap with other zones for purple tint
        zone.gridCells.forEach(cell => {
          const [cellX, cellY] = cell;
          let fillColor = zoneColors[zoneType];

          // Check if this cell is in both monster and player spawn zones
          if (zoneType === 'monsterSpawn') {
            const playerZones = mapZones?.playerSpawnZones || [];
            const isInPlayerZone = playerZones.some(pz =>
              pz.gridCells?.some(pc => pc[0] === cellX && pc[1] === cellY)
            );
            if (isInPlayerZone) {
              fillColor = 'rgba(128, 0, 128, 0.5)'; // Purple for overlap
            }
          } else if (zoneType === 'playerSpawn') {
            const monsterZones = mapZones?.monsterSpawnZones || [];
            const isInMonsterZone = monsterZones.some(mz =>
              mz.gridCells?.some(mc => mc[0] === cellX && mc[1] === cellY)
            );
            if (isInMonsterZone) {
              return; // Skip, already drawn as purple in monster pass
            }
          }

          const x = gridOffsetX + cellX * gridSize;
          const y = gridOffsetY + cellY * gridSize;

          ctx.fillStyle = fillColor;
          ctx.fillRect(x, y, gridSize, gridSize);

          // Draw border
          ctx.strokeStyle = zoneBorderColors[zoneType];
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, gridSize, gridSize);
        });
      }
    });
  });

  // Draw no-touch zones (shape-based)
  const noTouchZones = mapZones?.noTouchZones || [];

  noTouchZones.forEach(zone => {
    ctx.fillStyle = zoneColors.noTouch;
    ctx.strokeStyle = zoneBorderColors.noTouch;
    ctx.lineWidth = 2;

    if (zone.shape === 'rectangle') {
      const minX = Math.min(zone.startX, zone.endX);
      const maxX = Math.max(zone.startX, zone.endX);
      const minY = Math.min(zone.startY, zone.endY);
      const maxY = Math.max(zone.startY, zone.endY);
      const width = maxX - minX;
      const height = maxY - minY;

      // Transform from map coords to canvas coords
      const p1 = transformMapCoordsToCanvas(minX, minY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const p2 = transformMapCoordsToCanvas(maxX, maxY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    } else if (zone.shape === 'circle') {
      const centerX = zone.startX;
      const centerY = zone.startY;
      const radius = Math.sqrt(
        Math.pow(zone.endX - zone.startX, 2) +
        Math.pow(zone.endY - zone.startY, 2)
      );

      // Transform center
      const center = transformMapCoordsToCanvas(centerX, centerY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      // Scale radius (approximate)
      const scaledRadius = radius * (gridSize / 55); // Adjust based on typical grid size

      ctx.beginPath();
      ctx.arc(center.x, center.y, scaledRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (zone.shape === 'polygon' && zone.points && zone.points.length > 2) {
      ctx.beginPath();
      const firstPoint = transformMapCoordsToCanvas(zone.points[0][0], zone.points[0][1], state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      ctx.moveTo(firstPoint.x, firstPoint.y);

      for (let i = 1; i < zone.points.length; i++) {
        const point = transformMapCoordsToCanvas(zone.points[i][0], zone.points[i][1], state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
        ctx.lineTo(point.x, point.y);
      }

      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });

  // Draw current zone preview if drawing
  if (wallDrawingMode.currentZone && wallDrawingMode.activeZoneMode === 'noTouch') {
    const zone = wallDrawingMode.currentZone;
    const zoneDrawMode = wallDrawingMode.zoneDrawMode || 'rectangle';

    ctx.fillStyle = 'rgba(128, 128, 128, 0.3)';
    ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);

    if (zoneDrawMode === 'rectangle') {
      const minX = Math.min(zone.startX, zone.endX);
      const maxX = Math.max(zone.startX, zone.endX);
      const minY = Math.min(zone.startY, zone.endY);
      const maxY = Math.max(zone.startY, zone.endY);

      const p1 = transformMapCoordsToCanvas(minX, minY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const p2 = transformMapCoordsToCanvas(maxX, maxY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    } else if (zoneDrawMode === 'circle') {
      const centerX = zone.startX;
      const centerY = zone.startY;
      const radius = Math.sqrt(
        Math.pow(zone.endX - zone.startX, 2) +
        Math.pow(zone.endY - zone.startY, 2)
      );

      const center = transformMapCoordsToCanvas(centerX, centerY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const scaledRadius = radius * (gridSize / 55);

      ctx.beginPath();
      ctx.arc(center.x, center.y, scaledRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (zoneDrawMode === 'polygon' && zone.points && zone.points.length > 0) {
      ctx.beginPath();
      const firstPoint = transformMapCoordsToCanvas(zone.points[0][0], zone.points[0][1], state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      ctx.moveTo(firstPoint.x, firstPoint.y);

      for (let i = 1; i < zone.points.length; i++) {
        const point = transformMapCoordsToCanvas(zone.points[i][0], zone.points[i][1], state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
        ctx.lineTo(point.x, point.y);
      }

      // Draw to current mouse position
      const endPoint = transformMapCoordsToCanvas(zone.endX, zone.endY, state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      ctx.lineTo(endPoint.x, endPoint.y);

      ctx.stroke();

      // Draw points
      ctx.fillStyle = 'rgba(255, 255, 0, 0.8)';
      zone.points.forEach(point => {
        const p = transformMapCoordsToCanvas(point[0], point[1], state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.setLineDash([]);
  }

  // Draw current spawn zone preview (grid cells being selected)
  if (wallDrawingMode.currentZone && wallDrawingMode.activeZoneMode !== 'noTouch') {
    const zone = wallDrawingMode.currentZone;
    const activeMode = wallDrawingMode.activeZoneMode;

    // Choose preview color based on zone type
    const previewColors = {
      monsterSpawn: 'rgba(255, 0, 0, 0.5)',        // Red
      playerSpawn: 'rgba(0, 255, 0, 0.5)',         // Green
      specialA: 'rgba(255, 165, 0, 0.5)',          // Orange
      specialB: 'rgba(255, 255, 0, 0.5)'           // Yellow
    };

    const previewBorderColors = {
      monsterSpawn: 'rgba(255, 0, 0, 0.9)',
      playerSpawn: 'rgba(0, 255, 0, 0.9)',
      specialA: 'rgba(255, 165, 0, 0.9)',
      specialB: 'rgba(255, 255, 0, 0.9)'
    };

    if (zone.gridCells && zone.gridCells.length > 0) {
      ctx.fillStyle = previewColors[activeMode] || 'rgba(128, 128, 128, 0.5)';
      ctx.strokeStyle = previewBorderColors[activeMode] || 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]); // Dashed border to indicate preview

      zone.gridCells.forEach(cell => {
        const [cellX, cellY] = cell;
        const x = gridOffsetX + cellX * gridSize;
        const y = gridOffsetY + cellY * gridSize;

        ctx.fillRect(x, y, gridSize, gridSize);
        ctx.strokeRect(x, y, gridSize, gridSize);
      });

      ctx.setLineDash([]);
    }
  }

  // Draw building entry zones (Levels Panel)
  const buildingEntryZones = mapZones?.buildingEntryZones || [];
  const levelsPanel = state.levelsPanel;

  if (levelsPanel?.active && buildingEntryZones.length > 0) {
    buildingEntryZones.forEach(zone => {
      // Draw trigger zone (blue)
      ctx.fillStyle = 'rgba(74, 144, 226, 0.3)'; // Blue with transparency
      ctx.strokeStyle = 'rgba(74, 144, 226, 0.9)';
      ctx.lineWidth = 2;

      if (zone.shape === 'rectangle') {
        // Transform map-data coordinates to canvas coordinates
        const p1 = transformMapCoordsToCanvas(Math.min(zone.startX, zone.endX), Math.min(zone.startY, zone.endY), state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
        const p2 = transformMapCoordsToCanvas(Math.max(zone.startX, zone.endX), Math.max(zone.startY, zone.endY), state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

        ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
        ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);

        // Draw label
        ctx.fillStyle = 'rgba(74, 144, 226, 1.0)';
        ctx.font = 'bold 14px Inter, Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(zone.name || 'Building', p1.x + (p2.x - p1.x) / 2, p1.y + 20);
      }

      // Draw morph region (purple)
      if (zone.morphRegion) {
        const mr = zone.morphRegion;
        ctx.fillStyle = 'rgba(156, 89, 182, 0.2)'; // Purple with transparency
        ctx.strokeStyle = 'rgba(156, 89, 182, 0.8)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 5]);

        if (mr.shape === 'rectangle') {
          // Transform map-data coordinates to canvas coordinates
          const mp1 = transformMapCoordsToCanvas(Math.min(mr.startX, mr.endX), Math.min(mr.startY, mr.endY), state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
          const mp2 = transformMapCoordsToCanvas(Math.max(mr.startX, mr.endX), Math.max(mr.startY, mr.endY), state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

          ctx.fillRect(mp1.x, mp1.y, mp2.x - mp1.x, mp2.y - mp1.y);
          ctx.strokeRect(mp1.x, mp1.y, mp2.x - mp1.x, mp2.y - mp1.y);

          // Draw label
          ctx.fillStyle = 'rgba(156, 89, 182, 1.0)';
          ctx.setLineDash([]);
          ctx.font = '12px Inter, Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Morph Region', mp1.x + (mp2.x - mp1.x) / 2, mp1.y + (mp2.y - mp1.y) / 2);
        }

        ctx.setLineDash([]);
      }
    });
  }

  ctx.restore();
};

/**
 * Draw Levels Panel zones (building entry zones and previews)
 * This is separate from drawZones so it works without debug mode enabled
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 */
export const drawLevelsPanelZones = (ctx, state) => {
  const levelsPanel = state.levelsPanel;
  if (!levelsPanel?.active) return;

  const { zoomScale, panOffsetX, panOffsetY, mapZones, mapDataDimensions } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  // Draw existing building entry zones
  const buildingEntryZones = mapZones?.buildingEntryZones || [];
  buildingEntryZones.forEach(zone => {
    // Draw trigger zone with glowing white border
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 1.0)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 8;

    if (zone.shape === 'rectangle' || !zone.shape) {
      // Transform map-data coordinates to canvas coordinates
      const p1 = transformMapCoordsToCanvas(Math.min(zone.startX, zone.endX), Math.min(zone.startY, zone.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const p2 = transformMapCoordsToCanvas(Math.max(zone.startX, zone.endX), Math.max(zone.startY, zone.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);

      // Draw label
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 1.0)';
      ctx.font = 'bold 14px Inter, Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(zone.name || 'Building', p1.x + (p2.x - p1.x) / 2, p1.y + 20);
    }

    // Draw morph region with pink border
    if (zone.morphRegion) {
      const mr = zone.morphRegion;
      ctx.fillStyle = 'rgba(255, 105, 180, 0.2)';
      ctx.strokeStyle = 'rgba(255, 105, 180, 1.0)';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#FF69B4';
      ctx.shadowBlur = 5;
      ctx.setLineDash([10, 5]);

      if (mr.shape === 'rectangle' || !mr.shape) {
        // Transform map-data coordinates to canvas coordinates
        const mp1 = transformMapCoordsToCanvas(Math.min(mr.startX, mr.endX), Math.min(mr.startY, mr.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
        const mp2 = transformMapCoordsToCanvas(Math.max(mr.startX, mr.endX), Math.max(mr.startY, mr.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

        ctx.fillRect(mp1.x, mp1.y, mp2.x - mp1.x, mp2.y - mp1.y);
        ctx.strokeRect(mp1.x, mp1.y, mp2.x - mp1.x, mp2.y - mp1.y);

        // Draw label
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 105, 180, 1.0)';
        ctx.font = '12px Inter, Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Morph Region', mp1.x + (mp2.x - mp1.x) / 2, mp1.y + (mp2.y - mp1.y) / 2);
      }
      ctx.setLineDash([]);
    }
    ctx.shadowBlur = 0;
  });

  // Draw current building zone preview (when drawing in Levels panel)
  // Use glowing white for trigger zones, pink for morph regions
  // Show previews when: actively drawing OR have pending drawings waiting to be saved

  // Draw trigger zones - either during drawing (currentZone) or already drawn (pendingZones)
  const pendingZones = levelsPanel.pendingZones || [];
  const selectedIndex = levelsPanel.selectedPendingZoneIndex;

  // Draw all pending zones
  pendingZones.forEach((zone, index) => {
    const isSelected = selectedIndex === index;
    ctx.fillStyle = isSelected ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.2)';
    ctx.strokeStyle = isSelected ? '#00FF00' : 'rgba(255, 255, 255, 1.0)';
    ctx.lineWidth = isSelected ? 4 : 3;
    ctx.shadowColor = isSelected ? '#00FF00' : '#FFFFFF';
    ctx.shadowBlur = isSelected ? 15 : 8;
    ctx.setLineDash([5, 5]);

    if (zone.shape === 'rectangle' || !zone.shape) {
      const p1 = transformMapCoordsToCanvas(Math.min(zone.startX, zone.endX), Math.min(zone.startY, zone.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const p2 = transformMapCoordsToCanvas(Math.max(zone.startX, zone.endX), Math.max(zone.startY, zone.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    }
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
  });

  // Draw current zone being drawn
  if (levelsPanel.currentZone) {
    const zone = levelsPanel.currentZone;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 1.0)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 10;
    ctx.setLineDash([5, 5]);

    if (zone.shape === 'rectangle' || levelsPanel.shapeMode === 'rectangle') {
      const p1 = transformMapCoordsToCanvas(Math.min(zone.startX, zone.endX), Math.min(zone.startY, zone.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const p2 = transformMapCoordsToCanvas(Math.max(zone.startX, zone.endX), Math.max(zone.startY, zone.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    }
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
  }

  // Draw morph region preview (pending or currently drawing)
  const isMorphSelected = levelsPanel.selectedPendingZoneIndex === -2; // Use -2 for morph region
  const regionToRender = levelsPanel.currentMorphRegion || levelsPanel.pendingMorphRegion;
  if (regionToRender) {
    const region = regionToRender;
    ctx.fillStyle = isMorphSelected ? 'rgba(255, 105, 180, 0.4)' : 'rgba(255, 105, 180, 0.3)';
    ctx.strokeStyle = isMorphSelected ? '#00FF00' : 'rgba(255, 105, 180, 1.0)';
    ctx.lineWidth = isMorphSelected ? 4 : 3;
    ctx.setLineDash([10, 5]);

    if (region.shape === 'rectangle' || levelsPanel.shapeMode === 'rectangle') {
      const rp1 = transformMapCoordsToCanvas(Math.min(region.startX, region.endX), Math.min(region.startY, region.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const rp2 = transformMapCoordsToCanvas(Math.max(region.startX, region.endX), Math.max(region.startY, region.endY), mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

      ctx.fillRect(rp1.x, rp1.y, rp2.x - rp1.x, rp2.y - rp1.y);
      ctx.strokeRect(rp1.x, rp1.y, rp2.x - rp1.x, rp2.y - rp1.y);
    }
    ctx.setLineDash([]);
  }

  ctx.restore();
};

/**
 * Draw space occupation for large creatures
 * This draws semi-transparent overlays to show which spaces are occupied
 * by creatures larger than medium size
 */
export const drawSpaceOccupation = (ctx, state, characters, enemies) => {
  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const allEntities = [...characters, ...enemies];

  allEntities.forEach(entity => {
    // Only draw occupation for creatures that occupy multiple squares
    const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);
    const occupationWidth = sizeOccupation.width || 1;
    const occupationHeight = sizeOccupation.height || 1;

    if (occupationWidth <= 1 && occupationHeight <= 1) return;

    // Calculate the occupied area
    const startX = gridOffsetX + entity.gridX * gridSize;
    const startY = gridOffsetY + entity.gridY * gridSize;
    const occupiedWidth = occupationWidth * gridSize;
    const occupiedHeight = occupationHeight * gridSize;

    // Draw semi-transparent overlay for occupied area
    ctx.fillStyle = 'rgba(255, 0, 0, 0.05)';
    ctx.fillRect(startX, startY, occupiedWidth, occupiedHeight);

    // Draw border around occupied area
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(startX, startY, occupiedWidth, occupiedHeight);
  });

  ctx.restore();
};

/**
 * Effect icon definitions for visual display
 */
const EFFECT_ICONS = {
  // Buff effects - green/blue tones
  buff: { icon: '✨', color: '#4CAF50', bgColor: 'rgba(76, 175, 80, 0.8)' },
  healing: { icon: '💚', color: '#8BC34A', bgColor: 'rgba(139, 195, 74, 0.8)' },

  // Debuff effects - red/orange tones
  debuff: { icon: '💔', color: '#F44336', bgColor: 'rgba(244, 67, 54, 0.8)' },

  // Specific spell icons
  'Bless': { icon: '✝️', color: '#FFD700', bgColor: 'rgba(255, 215, 0, 0.8)' },
  'Bane': { icon: '💀', color: '#8B0000', bgColor: 'rgba(139, 0, 0, 0.8)' },
  'Shield of Faith': { icon: '🛡️', color: '#4169E1', bgColor: 'rgba(65, 105, 225, 0.8)' },
  'Mage Armor': { icon: '🔮', color: '#9370DB', bgColor: 'rgba(147, 112, 219, 0.8)' },
  'Shield': { icon: '🛡️', color: '#87CEEB', bgColor: 'rgba(135, 206, 235, 0.8)' },
  'Haste': { icon: '⚡', color: '#FFD700', bgColor: 'rgba(255, 215, 0, 0.8)' },
  'Slow': { icon: '🐌', color: '#808080', bgColor: 'rgba(128, 128, 128, 0.8)' },
  'Hex': { icon: '🎯', color: '#800080', bgColor: 'rgba(128, 0, 128, 0.8)' },
  "Hunter's Mark": { icon: '🎯', color: '#228B22', bgColor: 'rgba(34, 139, 34, 0.8)' },
  'Hold Person': { icon: '🔒', color: '#FF4500', bgColor: 'rgba(255, 69, 0, 0.8)' },
  'Hold Monster': { icon: '🔒', color: '#FF4500', bgColor: 'rgba(255, 69, 0, 0.8)' },
  'Invisibility': { icon: '👻', color: '#ADD8E6', bgColor: 'rgba(173, 216, 230, 0.8)' },
  'Greater Invisibility': { icon: '👻', color: '#E6E6FA', bgColor: 'rgba(230, 230, 250, 0.8)' },
  'Blur': { icon: '💨', color: '#B0C4DE', bgColor: 'rgba(176, 196, 222, 0.8)' },
  'Mirror Image': { icon: '🪞', color: '#C0C0C0', bgColor: 'rgba(192, 192, 192, 0.8)' },
  'Heroism': { icon: '⚔️', color: '#DAA520', bgColor: 'rgba(218, 165, 32, 0.8)' },
  'Aid': { icon: '❤️', color: '#FF69B4', bgColor: 'rgba(255, 105, 180, 0.8)' },
  'Death Ward': { icon: '☠️', color: '#FFD700', bgColor: 'rgba(255, 215, 0, 0.8)' },
  'Barkskin': { icon: '🌳', color: '#8B4513', bgColor: 'rgba(139, 69, 19, 0.8)' },
  'Spirit Guardians': { icon: '👼', color: '#FFD700', bgColor: 'rgba(255, 215, 0, 0.8)' },
  'Guidance': { icon: '🌟', color: '#FFD700', bgColor: 'rgba(255, 215, 0, 0.8)' },
  'Resistance': { icon: '🔰', color: '#32CD32', bgColor: 'rgba(50, 205, 50, 0.8)' },
  'Faerie Fire': { icon: '🌈', color: '#FF69B4', bgColor: 'rgba(255, 105, 180, 0.8)' },

  // Concentration indicator
  concentration: { icon: '🎯', color: '#FF8C00', bgColor: 'rgba(255, 140, 0, 0.9)' }
};

/**
 * Get effect icon configuration for a spell effect
 */
const getEffectIconConfig = (effect) => {
  // Check for specific spell name first
  if (EFFECT_ICONS[effect.spellName]) {
    return EFFECT_ICONS[effect.spellName];
  }

  // Fall back to effect type
  if (effect.effectType && EFFECT_ICONS[effect.effectType]) {
    return EFFECT_ICONS[effect.effectType];
  }

  // Default based on effect type
  if (effect.effectType === EFFECT_TYPES.BUFF || effect.effectType === EFFECT_TYPES.HEALING) {
    return EFFECT_ICONS.buff;
  } else if (effect.effectType === EFFECT_TYPES.DEBUFF) {
    return EFFECT_ICONS.debuff;
  }

  // Generic fallback
  return { icon: '⭐', color: '#FFFFFF', bgColor: 'rgba(128, 128, 128, 0.8)' };
};

/**
 * Draw active spell effects on tokens
 * Shows buff/debuff icons above tokens with tooltips
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state containing activeEffects
 * @param {Array} characters - Player characters
 * @param {Array} enemies - Enemy entities
 */
export const drawActiveEffects = (ctx, state, characters, enemies) => {
  const activeEffects = state.activeEffects;
  if (!activeEffects || (typeof activeEffects === 'object' && Object.keys(activeEffects).length === 0)) {
    return;
  }

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const currentRound = state.rightPanel?.round || 1;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const allEntities = [...(characters || []), ...(enemies || [])];

  allEntities.forEach(entity => {
    // Get effects for this entity
    const entityEffects = getActiveEffects(activeEffects, entity.id);
    if (!entityEffects || entityEffects.length === 0) return;

    // Get entity position
    const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);
    const occupationWidth = sizeOccupation.width || 1;
    const occupationHeight = sizeOccupation.height || 1;

    const tokenCenterX = gridOffsetX + entity.gridX * gridSize + (occupationWidth * gridSize) / 2;
    const tokenCenterY = gridOffsetY + entity.gridY * gridSize + (occupationHeight * gridSize) / 2;
    const tokenRadius = gridSize * 0.45 * (entity.sizeScale || getSizeScale(entity.size) || 1.0);

    // Calculate icon positioning
    const iconSize = Math.max(14, gridSize * 0.25);
    const iconSpacing = iconSize + 2;
    const maxIconsPerRow = Math.min(entityEffects.length, 4);
    const totalWidth = maxIconsPerRow * iconSpacing - 2;
    const startX = tokenCenterX - totalWidth / 2;
    const startY = tokenCenterY - tokenRadius - iconSize - 8; // Above the token

    // Separate effects by type for priority display
    const concentrationEffects = entityEffects.filter(e => e.concentration && e.casterId === entity.id);
    const buffEffects = entityEffects.filter(e => e.effectType === EFFECT_TYPES.BUFF && !(e.concentration && e.casterId === entity.id));
    const debuffEffects = entityEffects.filter(e => e.effectType === EFFECT_TYPES.DEBUFF);
    const otherEffects = entityEffects.filter(e =>
      e.effectType !== EFFECT_TYPES.BUFF &&
      e.effectType !== EFFECT_TYPES.DEBUFF &&
      !(e.concentration && e.casterId === entity.id)
    );

    // Combine in display order: concentration, buffs, debuffs, other
    const displayEffects = [...concentrationEffects, ...buffEffects, ...debuffEffects, ...otherEffects].slice(0, 6);

    // Draw effect icons
    displayEffects.forEach((effect, index) => {
      const row = Math.floor(index / maxIconsPerRow);
      const col = index % maxIconsPerRow;
      const iconX = startX + col * iconSpacing + iconSize / 2;
      const iconY = startY - row * (iconSize + 4);

      // Get icon config
      let iconConfig;
      if (effect.concentration && effect.casterId === entity.id) {
        iconConfig = EFFECT_ICONS.concentration;
      } else {
        iconConfig = getEffectIconConfig(effect);
      }

      // Draw icon background circle
      ctx.beginPath();
      ctx.arc(iconX, iconY, iconSize / 2 + 2, 0, Math.PI * 2);
      ctx.fillStyle = iconConfig.bgColor;
      ctx.fill();

      // Draw border with glow for concentration
      if (effect.concentration && effect.casterId === entity.id) {
        const time = Date.now() / 500;
        const pulse = Math.sin(time) * 0.3 + 0.7;
        ctx.strokeStyle = `rgba(255, 140, 0, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = '#FF8C00';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = iconConfig.color;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw the icon emoji/symbol
      ctx.font = `${iconSize * 0.7}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(iconConfig.icon, iconX, iconY);

      // Draw duration indicator if effect has duration
      if (effect.expiresRound && effect.durationRounds) {
        const roundsRemaining = Math.max(0, effect.expiresRound - currentRound);
        const durationPercent = roundsRemaining / effect.durationRounds;

        // Draw duration arc around the icon
        ctx.beginPath();
        ctx.arc(iconX, iconY, iconSize / 2 + 4, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * durationPercent), false);
        ctx.strokeStyle = durationPercent > 0.25 ? iconConfig.color : '#FF0000';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw round count for short durations
        if (roundsRemaining <= 3 && roundsRemaining > 0) {
          ctx.font = `bold ${iconSize * 0.4}px Arial`;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2;
          ctx.strokeText(roundsRemaining.toString(), iconX + iconSize / 2 + 2, iconY + iconSize / 2 + 2);
          ctx.fillText(roundsRemaining.toString(), iconX + iconSize / 2 + 2, iconY + iconSize / 2 + 2);
        }
      }
    });

    // If there are more effects than displayed, show count indicator
    if (entityEffects.length > 6) {
      const moreCount = entityEffects.length - 6;
      const indicatorX = tokenCenterX + totalWidth / 2 + 10;
      const indicatorY = startY;

      ctx.font = `bold ${iconSize * 0.5}px Arial`;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.strokeText(`+${moreCount}`, indicatorX, indicatorY);
      ctx.fillText(`+${moreCount}`, indicatorX, indicatorY);
    }
  });

  ctx.restore();
};

/**
 * Draw concentration indicator on caster token
 * Shows which character is concentrating on a spell
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Array} characters - Player characters
 * @param {Array} enemies - Enemy entities
 */
export const drawConcentrationIndicators = (ctx, state, characters, enemies) => {
  const activeEffects = state.activeEffects;
  if (!activeEffects) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const allEntities = [...(characters || []), ...(enemies || [])];

  allEntities.forEach(entity => {
    // Check if this entity is concentrating
    const concentrationSpell = getConcentrationSpell(activeEffects, entity.id);
    if (!concentrationSpell) return;

    // Get entity position
    const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);
    const occupationWidth = sizeOccupation.width || 1;
    const occupationHeight = sizeOccupation.height || 1;

    const tokenCenterX = gridOffsetX + entity.gridX * gridSize + (occupationWidth * gridSize) / 2;
    const tokenCenterY = gridOffsetY + entity.gridY * gridSize + (occupationHeight * gridSize) / 2;
    const tokenRadius = gridSize * 0.45 * (entity.sizeScale || getSizeScale(entity.size) || 1.0);

    // Draw pulsing concentration ring around token
    const time = Date.now() / 400;
    const pulse = Math.sin(time) * 0.3 + 0.7;

    ctx.beginPath();
    ctx.arc(tokenCenterX, tokenCenterY, tokenRadius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 140, 0, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw spell name indicator below token
    const labelY = tokenCenterY + tokenRadius + 18;
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Background for text
    const textWidth = ctx.measureText(`⚡${concentrationSpell.spellName}`).width;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(tokenCenterX - textWidth / 2 - 4, labelY - 8, textWidth + 8, 16);

    // Draw text
    ctx.fillStyle = '#FF8C00';
    ctx.fillText(`⚡${concentrationSpell.spellName}`, tokenCenterX, labelY);
  });

  ctx.restore();
};

/**
 * Calculate which entities are affected by an AoE at a given position
 * @param {Object} state - Game state
 * @param {Object} position - { gridX, gridY } position of AoE center
 * @param {Object} targetingMode - Targeting mode config with shape, size, width
 * @param {Object} casterPos - { gridX, gridY } caster position (for cones/lines)
 * @returns {Array} Array of affected entity IDs
 */
export const calculateAoEAffectedTargets = (state, position, targetingMode, casterPos) => {
  const affectedTargets = [];
  const allEntities = [...(state.characters || []), ...(state.enemies || [])];

  const aoeShape = targetingMode.shape || 'circle';
  const aoeSize = targetingMode.size || 20; // in feet
  const aoeWidth = targetingMode.width || 5; // for lines, in feet
  const radiusInCells = aoeSize / 5;
  const widthInCells = aoeWidth / 5;

  const casterGridX = casterPos?.gridX ?? 0;
  const casterGridY = casterPos?.gridY ?? 0;
  const posGridX = position?.gridX ?? 0;
  const posGridY = position?.gridY ?? 0;

  allEntities.forEach(ent => {
    const entX = ent.gridX;
    const entY = ent.gridY;
    let isInAoE = false;

    switch (aoeShape) {
      case 'circle':
      case 'sphere': {
        const dx = entX - posGridX;
        const dy = entY - posGridY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        isInAoE = distance <= radiusInCells;
        break;
      }

      case 'cone': {
        const coneAngle = Math.PI / 6;
        const targetAngle = Math.atan2(posGridY - casterGridY, posGridX - casterGridX);
        const dx = entX - casterGridX;
        const dy = entY - casterGridY;
        const distanceToEnt = Math.sqrt(dx * dx + dy * dy);
        const angleToEnt = Math.atan2(dy, dx);
        let angleDiff = Math.abs(angleToEnt - targetAngle);
        if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
        isInAoE = distanceToEnt <= radiusInCells && angleDiff <= coneAngle;
        break;
      }

      case 'line': {
        const dx = posGridX - casterGridX;
        const dy = posGridY - casterGridY;
        const lineLength = Math.sqrt(dx * dx + dy * dy);
        if (lineLength === 0) break;
        const dirX = dx / lineLength;
        const dirY = dy / lineLength;
        const toEntX = entX - casterGridX;
        const toEntY = entY - casterGridY;
        const projection = toEntX * dirX + toEntY * dirY;
        if (projection >= 0 && projection <= radiusInCells) {
          const perpX = toEntX - projection * dirX;
          const perpY = toEntY - projection * dirY;
          const perpDist = Math.sqrt(perpX * perpX + perpY * perpY);
          isInAoE = perpDist <= widthInCells / 2;
        }
        break;
      }

      case 'cube': {
        const halfSize = radiusInCells;
        const dx = Math.abs(entX - posGridX);
        const dy = Math.abs(entY - posGridY);
        isInAoE = dx <= halfSize && dy <= halfSize;
        break;
      }

      default:
        const defaultDx = entX - posGridX;
        const defaultDy = entY - posGridY;
        isInAoE = Math.sqrt(defaultDx * defaultDx + defaultDy * defaultDy) <= radiusInCells;
    }

    if (isInAoE) {
      affectedTargets.push(ent.id);
    }
  });

  return affectedTargets;
};

/**
 * Draw floor item caches on the game board
 * Shows groups of items that have been dropped on the ground
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state containing floorItemCaches
 */
export const drawFloorItems = (ctx, state) => {
  const caches = state.floorItemCaches || [];
  // Fallback: legacy floorItems
  const legacyItems = state.floorItems || [];
  if (caches.length === 0 && legacyItems.length === 0) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const time = Date.now() / 1000;
  const pulse = Math.sin(time * 2) * 0.2 + 0.8;

  // If we have caches, render them
  if (caches.length > 0) {
    caches.forEach(cache => {
      // Hidden caches: skip entirely (GM could see dimmed, but for simplicity we dim)
      const isHidden = cache.hidden;
      const itemCount = cache.items ? cache.items.length : 0;
      if (itemCount === 0) return;

      const centerX = gridOffsetX + cache.gridX * gridSize + gridSize / 2;
      const centerY = gridOffsetY + cache.gridY * gridSize + gridSize / 2;
      const itemSize = gridSize * 0.4;
      const globalAlpha = isHidden ? 0.3 : 1.0;

      ctx.save();
      ctx.globalAlpha = globalAlpha;

      // Stack shadow effect for multi-item caches
      if (itemCount > 1) {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 4;
        // Draw offset shadow circles
        for (let i = Math.min(itemCount - 1, 2); i > 0; i--) {
          ctx.beginPath();
          ctx.arc(centerX + i * 2, centerY + i * 2, itemSize / 2 + 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(30, 30, 30, 0.5)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(180, 140, 60, 0.4)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Main item glow
      ctx.save();
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 10 * pulse;

      // Background circle
      ctx.beginPath();
      ctx.arc(centerX, centerY, itemSize / 2 + 4, 0, Math.PI * 2);
      ctx.fillStyle = itemCount > 1 ? 'rgba(40, 30, 10, 0.75)' : 'rgba(0, 0, 0, 0.6)';
      ctx.fill();
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.restore();

      // Icon: first item's icon for single, chest for multi
      const icon = itemCount === 1
        ? (cache.items[0].icon || '📦')
        : '🎒';
      ctx.font = `${itemSize}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(icon, centerX, centerY);

      // Count badge for multi-item caches
      if (itemCount > 1) {
        const badgeRadius = gridSize * 0.12;
        const badgeX = centerX + itemSize / 2 + 2;
        const badgeY = centerY - itemSize / 2 - 2;

        ctx.beginPath();
        ctx.arc(badgeX, badgeY, badgeRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD700';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = `bold ${badgeRadius * 1.3}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#000';
        ctx.fillText(String(itemCount), badgeX, badgeY);
      }

      // Cache name label (if custom name and > 1 item)
      if (itemCount > 1 && cache.name && cache.name !== 'Item Cache') {
        ctx.font = `bold ${gridSize * 0.14}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(255, 215, 0, 0.9)';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.lineWidth = 2;
        ctx.strokeText(cache.name, centerX, centerY + itemSize / 2 + 6);
        ctx.fillText(cache.name, centerX, centerY + itemSize / 2 + 6);
      }

      // Hidden indicator (eye with slash)
      if (isHidden) {
        ctx.font = `${gridSize * 0.16}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('🚫', centerX, centerY - itemSize / 2 - 4);
      }

      ctx.restore();
    });
  } else {
    // Legacy fallback: render individual floorItems
    legacyItems.forEach(item => {
      const centerX = gridOffsetX + item.gridX * gridSize + gridSize / 2;
      const centerY = gridOffsetY + item.gridY * gridSize + gridSize / 2;
      const itemSize = gridSize * 0.4;

      ctx.save();
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 10 * pulse;

      ctx.beginPath();
      ctx.arc(centerX, centerY, itemSize / 2 + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fill();
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.restore();

      ctx.font = `${itemSize}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(item.icon || '📦', centerX, centerY);
    });
  }

  ctx.restore();
};

/**
 * Draw floor item tooltip when long pressing
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Object} hoveredFloorItem - The floor item being hovered/long pressed
 */
export const drawFloorItemTooltip = (ctx, state, hoveredFloorItem) => {
  if (!hoveredFloorItem) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const centerX = gridOffsetX + hoveredFloorItem.gridX * gridSize + gridSize / 2;
  const centerY = gridOffsetY + hoveredFloorItem.gridY * gridSize;

  // Get item name
  const itemName = hoveredFloorItem.name || hoveredFloorItem.data?.name || 'Unknown Item';

  // Measure text
  ctx.font = 'bold 14px Arial';
  const textWidth = ctx.measureText(itemName).width;
  const padding = 8;
  const tooltipWidth = textWidth + padding * 2;
  const tooltipHeight = 24;
  const tooltipX = centerX - tooltipWidth / 2;
  const tooltipY = centerY - tooltipHeight - 10;

  // Draw tooltip background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeStyle = '#FFD700';
  ctx.lineWidth = 2;

  // Rounded rectangle
  const radius = 6;
  ctx.beginPath();
  ctx.moveTo(tooltipX + radius, tooltipY);
  ctx.lineTo(tooltipX + tooltipWidth - radius, tooltipY);
  ctx.quadraticCurveTo(tooltipX + tooltipWidth, tooltipY, tooltipX + tooltipWidth, tooltipY + radius);
  ctx.lineTo(tooltipX + tooltipWidth, tooltipY + tooltipHeight - radius);
  ctx.quadraticCurveTo(tooltipX + tooltipWidth, tooltipY + tooltipHeight, tooltipX + tooltipWidth - radius, tooltipY + tooltipHeight);
  ctx.lineTo(tooltipX + radius, tooltipY + tooltipHeight);
  ctx.quadraticCurveTo(tooltipX, tooltipY + tooltipHeight, tooltipX, tooltipY + tooltipHeight - radius);
  ctx.lineTo(tooltipX, tooltipY + radius);
  ctx.quadraticCurveTo(tooltipX, tooltipY, tooltipX + radius, tooltipY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Draw pointer triangle
  ctx.beginPath();
  ctx.moveTo(centerX - 6, tooltipY + tooltipHeight);
  ctx.lineTo(centerX, tooltipY + tooltipHeight + 6);
  ctx.lineTo(centerX + 6, tooltipY + tooltipHeight);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#FFD700';
  ctx.stroke();

  // Draw text
  ctx.fillStyle = '#FFD700';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(itemName, centerX, tooltipY + tooltipHeight / 2);

  ctx.restore();
};

/**
 * Draw morphed map regions for active building entry zones
 * When a friendly token enters a morph region, the target map (roof-off) is shown
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} state - Game state
 * @param {Map} preloadedImages - Pre-loaded map images (from LevelsZoneManager)
 */
export const drawMorphedMapRegions = (ctx, state, preloadedImages) => {
  const activeMorphZones = state.levelsPanel?.activeMorphZones || {};
  const buildingEntryZones = state.mapZones?.buildingEntryZones || [];
  const morphTransitions = state.levelsPanel?.morphTransitions || {};

  // Skip if no active zones
  const activeZoneIds = Object.keys(activeMorphZones).filter(id => activeMorphZones[id]?.isActive);
  if (activeZoneIds.length === 0) return;

  const { zoomScale, panOffsetX, panOffsetY, mapDataDimensions } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  activeZoneIds.forEach(zoneId => {
    const zone = buildingEntryZones.find(z => z._id === zoneId);
    if (!zone || !zone.morphRegion || !zone.targetMap) return;

    // Get preloaded target map image
    const targetImage = preloadedImages?.get(zone.targetMap);
    if (!targetImage) return;

    const mr = zone.morphRegion;
    const transition = morphTransitions[zoneId];
    const opacity = transition?.opacity ?? 1.0;

    // Transform morph region coordinates from map-data space to canvas space
    const p1 = transformMapCoordsToCanvas(
      mr.startX, mr.startY, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration
    );
    const p2 = transformMapCoordsToCanvas(
      mr.endX, mr.endY, mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration
    );

    const canvasMinX = Math.min(p1.x, p2.x);
    const canvasMinY = Math.min(p1.y, p2.y);
    const canvasMaxX = Math.max(p1.x, p2.x);
    const canvasMaxY = Math.max(p1.y, p2.y);
    const canvasWidth = canvasMaxX - canvasMinX;
    const canvasHeight = canvasMaxY - canvasMinY;

    // Set up clipping region in canvas space
    ctx.save();

    if (mr.shape === 'polygon' && mr.points && mr.points.length > 2) {
      // Transform polygon points to canvas space
      ctx.beginPath();
      const firstPt = transformMapCoordsToCanvas(
        mr.points[0][0], mr.points[0][1], mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration
      );
      ctx.moveTo(firstPt.x, firstPt.y);
      for (let i = 1; i < mr.points.length; i++) {
        const pt = transformMapCoordsToCanvas(
          mr.points[i][0], mr.points[i][1], mapDataDimensions, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration
        );
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.clip();
    } else {
      // Clip to rectangle in canvas space
      ctx.beginPath();
      ctx.rect(canvasMinX, canvasMinY, canvasWidth, canvasHeight);
      ctx.clip();
    }

    // Apply opacity for transitions
    ctx.globalAlpha = opacity;

    // Draw the target map (roof-off) to fill the EXACT same rectangle as the base map.
    // Both maps represent the same physical space, so they must cover the same screen area.
    //
    // KEY INSIGHT: The CSS map uses left/top (OUTSIDE the transform), so its position
    // is NOT scaled by zoom. But the canvas draws INSIDE ctx.scale(zoom), so coordinates
    // ARE multiplied by zoom. Dividing by zoomScale cancels this, matching CSS behavior.
    const gc = state.gridConfiguration;
    const renderedW = (gc?.scaleFactorX || 1) * (gc?.mapPixelWidth || 1920);
    const renderedH = (gc?.scaleFactorY || 1) * (gc?.mapPixelHeight || 1080);

    ctx.drawImage(
      targetImage,
      gridOffsetX / zoomScale,
      gridOffsetY / zoomScale,
      renderedW,
      renderedH
    );

    ctx.restore();
  });

  ctx.restore();
};

export const drawSpellTemplate = (ctx, state, canvasRef) => {
  if (!state.spellCastingState?.active || !state.spellCastingState.targetingMode) return;

  const { spell, caster, targetingMode } = state.spellCastingState;
  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  if (targetingMode.type === 'aoe') {
    // Draw AoE template at mouse position
    const mouseX = state.mousePosition?.x || 0;
    const mouseY = state.mousePosition?.y || 0;

    // Convert mouse position to grid coordinates
    const gridX = Math.floor((mouseX - panOffsetX - gridOffsetX) / (gridSize * zoomScale));
    const gridY = Math.floor((mouseY - panOffsetY - gridOffsetY) / (gridSize * zoomScale));

    const centerX = gridOffsetX + gridX * gridSize + gridSize / 2;
    const centerY = gridOffsetY + gridY * gridSize + gridSize / 2;

    // Get caster position (needed for cones and lines)
    let casterGridX = caster?.gridX;
    let casterGridY = caster?.gridY;

    // Try to find caster position from state if not on caster object
    if (casterGridX === undefined || casterGridY === undefined) {
      const charFromState = state.characters?.find(c => c.id === state.spellCastingState.casterId);
      if (charFromState && charFromState.gridX !== undefined) {
        casterGridX = charFromState.gridX;
        casterGridY = charFromState.gridY;
      }
    }

    const casterCenterX = gridOffsetX + (casterGridX || 0) * gridSize + gridSize / 2;
    const casterCenterY = gridOffsetY + (casterGridY || 0) * gridSize + gridSize / 2;

    // Determine template type and size
    const templateType = targetingMode.shape || 'circle';
    const templateSize = targetingMode.size || 10; // Default 10ft radius
    const radiusInCells = Math.ceil(templateSize / 5); // Convert feet to grid cells (5ft per cell)
    const radiusInPixels = radiusInCells * gridSize;
    const templateWidth = targetingMode.width || 5; // Default 5ft width for lines
    const widthInPixels = Math.ceil(templateWidth / 5) * gridSize;

    ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);

    switch (templateType) {
      case 'circle':
      case 'sphere':
        ctx.beginPath();
        ctx.arc(centerX, centerY, radiusInPixels, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;

      case 'cone': {
        // Calculate cone direction based on caster position to mouse position
        const angle = Math.atan2(centerY - casterCenterY, centerX - casterCenterX);
        const coneLength = radiusInPixels; // Cone length is the size in feet converted to pixels

        // D&D 5e cone: 53 degree angle (approximately PI/3 radians total, PI/6 each side)
        const coneAngle = Math.PI / 6; // 30 degrees each side = 60 degree cone

        ctx.beginPath();
        ctx.moveTo(casterCenterX, casterCenterY);
        ctx.arc(casterCenterX, casterCenterY, coneLength, angle - coneAngle, angle + coneAngle);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Draw direction indicator line
        ctx.beginPath();
        ctx.moveTo(casterCenterX, casterCenterY);
        ctx.lineTo(
          casterCenterX + Math.cos(angle) * coneLength,
          casterCenterY + Math.sin(angle) * coneLength
        );
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'line': {
        // Calculate line direction from caster to mouse position
        const angle = Math.atan2(centerY - casterCenterY, centerX - casterCenterX);
        const lineLength = radiusInPixels; // Line length is the size in feet converted to pixels

        // Calculate end point
        const endX = casterCenterX + Math.cos(angle) * lineLength;
        const endY = casterCenterY + Math.sin(angle) * lineLength;

        // Calculate perpendicular offset for line width
        const perpAngle = angle + Math.PI / 2;
        const halfWidth = widthInPixels / 2;

        // Draw the line as a rectangle
        ctx.beginPath();
        ctx.moveTo(
          casterCenterX + Math.cos(perpAngle) * halfWidth,
          casterCenterY + Math.sin(perpAngle) * halfWidth
        );
        ctx.lineTo(
          endX + Math.cos(perpAngle) * halfWidth,
          endY + Math.sin(perpAngle) * halfWidth
        );
        ctx.lineTo(
          endX - Math.cos(perpAngle) * halfWidth,
          endY - Math.sin(perpAngle) * halfWidth
        );
        ctx.lineTo(
          casterCenterX - Math.cos(perpAngle) * halfWidth,
          casterCenterY - Math.sin(perpAngle) * halfWidth
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Draw center line for clarity
        ctx.beginPath();
        ctx.moveTo(casterCenterX, casterCenterY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'cube':
        const cubeSize = radiusInPixels * 2;
        ctx.fillRect(centerX - cubeSize / 2, centerY - cubeSize / 2, cubeSize, cubeSize);
        ctx.strokeRect(centerX - cubeSize / 2, centerY - cubeSize / 2, cubeSize, cubeSize);
        break;

      default:
        // Default to circle
        ctx.beginPath();
        ctx.arc(centerX, centerY, radiusInPixels, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
    }

    ctx.setLineDash([]);
  }

  ctx.restore();
};

export const drawMonsterSuggestionPreview = (ctx, state) => {
  const suggestionState = state.monsterSuggestionState;
  if (!suggestionState?.active || suggestionState.hoveredSuggestionIndex === null) return;

  const suggestion = suggestionState.suggestions[suggestionState.hoveredSuggestionIndex];
  if (!suggestion) return;

  let enemy = state.turnOrder?.find(e => e.id === suggestionState.enemyId)?.entity;
  if (!enemy) enemy = state.enemies?.find(e => e.id === suggestionState.enemyId);
  if (!enemy) enemy = state.characters?.find(c => c.id === suggestionState.enemyId);
  if (!enemy) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const startX = gridOffsetX + enemy.gridX * gridSize + gridSize / 2;
  const startY = gridOffsetY + enemy.gridY * gridSize + gridSize / 2;

  let currentX = startX;
  let currentY = startY;

  // Draw Movement Destination & Path if exists
  if (suggestion.destination) {
    const destX = gridOffsetX + suggestion.destination.x * gridSize + gridSize / 2;
    const destY = gridOffsetY + suggestion.destination.y * gridSize + gridSize / 2;

    // Draw Path Line
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(destX, destY);
    ctx.strokeStyle = '#aa8844';
    ctx.lineWidth = 3 / zoomScale;
    ctx.setLineDash([8, 8]);
    ctx.stroke();

    // Draw Destination Ghost Box
    ctx.fillStyle = 'rgba(170, 136, 68, 0.3)';
    ctx.strokeStyle = '#aa8844';
    ctx.lineWidth = 2 / zoomScale;
    ctx.setLineDash([]);
    ctx.fillRect(destX - gridSize / 2, destY - gridSize / 2, gridSize, gridSize);
    ctx.strokeRect(destX - gridSize / 2, destY - gridSize / 2, gridSize, gridSize);

    currentX = destX;
    currentY = destY;
  }

  // Draw Target Highlight & Attack Line
  if (suggestion.target) {
    const targetX = gridOffsetX + suggestion.target.gridX * gridSize + gridSize / 2;
    const targetY = gridOffsetY + suggestion.target.gridY * gridSize + gridSize / 2;

    // Draw Attack Line
    ctx.beginPath();
    ctx.moveTo(currentX, currentY);
    ctx.lineTo(targetX, targetY);
    ctx.strokeStyle = 'rgba(255, 68, 68, 0.8)';
    ctx.lineWidth = 4 / zoomScale;
    ctx.setLineDash([10, 5]);
    ctx.stroke();

    // Draw Target Highlight
    ctx.beginPath();
    ctx.arc(targetX, targetY, gridSize * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 68, 68, 0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 68, 68, 0.9)';
    ctx.lineWidth = 3 / zoomScale;
    ctx.setLineDash([]);
    ctx.stroke();
  }

  ctx.restore();
};
