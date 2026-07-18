import { transformMapCoordsToCanvas, transformMapCoordsToCanvasFreeGrid } from '../../utils/mapLoader';
import { getSizeScale, getSizeSpaceOccupation } from '../../config/sizeModifiers';

export const getRenderedGridMetrics = (state) => {
  const gridConfig = state.gridConfiguration || {};
  const scaleX = Number.isFinite(gridConfig.scaleFactorX) ? gridConfig.scaleFactorX : 1;
  const scaleY = Number.isFinite(gridConfig.scaleFactorY) ? gridConfig.scaleFactorY : scaleX;
  const configuredGridSize = gridConfig.gridCellSize || state.gridSize || 50;
  const nativeGridSize = gridConfig.mapGridSize || configuredGridSize;
  const usesNativeGridSize = gridConfig.mapGridSize &&
    configuredGridSize >= nativeGridSize * 0.95 &&
    (Math.abs(scaleX - 1) > 0.001 || Math.abs(scaleY - 1) > 0.001);
  const gridSizeX = usesNativeGridSize ? nativeGridSize * scaleX : configuredGridSize;
  const gridSizeY = usesNativeGridSize ? nativeGridSize * scaleY : configuredGridSize;

  return {
    gridSize: Math.min(gridSizeX, gridSizeY),
    gridSizeX,
    gridSizeY,
    gridOffsetX: Number.isFinite(gridConfig.gridOffsetX) ? gridConfig.gridOffsetX : (state.gridOffsetX || 0),
    gridOffsetY: Number.isFinite(gridConfig.gridOffsetY) ? gridConfig.gridOffsetY : (state.gridOffsetY || 0)
  };
};

export const getGridPosition = (clientX, clientY, state, canvasRef, videoRef = null) => {
  const canvas = canvasRef.current;
  if (!canvas) return null;

  const rect = canvas.getBoundingClientRect();
  // Rendering uses logical CSS pixels after the context's DPR transform. Map
  // pointer coordinates into that same space without counting DPR twice. Use
  // the ratio that configured the canvas: the browser's current ratio may have
  // changed while the tab was hidden, before the resize lifecycle catches up.
  const configuredDpr = Number(canvas.__vttDevicePixelRatio);
  const styledWidth = Number.parseFloat(canvas.style.width);
  const styledHeight = Number.parseFloat(canvas.style.height);
  const fallbackDprX = styledWidth > 0 ? canvas.width / styledWidth : (window.devicePixelRatio || 1);
  const fallbackDprY = styledHeight > 0 ? canvas.height / styledHeight : (window.devicePixelRatio || 1);
  const logicalCanvasWidth = Number(canvas.__vttLogicalWidth) || canvas.width / (configuredDpr || fallbackDprX);
  const logicalCanvasHeight = Number(canvas.__vttLogicalHeight) || canvas.height / (configuredDpr || fallbackDprY);
  const cssToLogicalX = rect.width > 0 ? logicalCanvasWidth / rect.width : 1;
  const cssToLogicalY = rect.height > 0 ? logicalCanvasHeight / rect.height : 1;
  const canvasX = (clientX - rect.left) * cssToLogicalX;
  const canvasY = (clientY - rect.top) * cssToLogicalY;
  let x = (canvasX - state.panOffsetX) / state.zoomScale;
  let y = (canvasY - state.panOffsetY) / state.zoomScale;

  // Adjust for 180° rotation
  if (state.battlemapRotation === 180) {
    const centerX = logicalCanvasWidth / 2;
    const centerY = logicalCanvasHeight / 2;
    x = centerX - (x - centerX);
    y = centerY - (y - centerY);
  }

  let gridX, gridY;
  const isFreeGrid = state.settings.physicalGridSize === 'freegrid';

  if (isFreeGrid) {
    // Free Grid mode: use the grid configuration that's already computed by the resize handler
    // The canvas coordinates (x, y) need to be mapped to the grid system using the grid configuration
    // Use the grid offset and grid cell size from the configuration
    const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

    // Calculate grid position using the configured grid size and offset
    gridX = Math.floor((x - gridOffsetX) / gridSize);
    gridY = Math.floor((y - gridOffsetY) / gridSize);

    // worldX/worldY should be the actual click position for door detection, not grid center
    return { gridX, gridY, worldX: x, worldY: y };
  } else {
    // Standard mode: use map grid offsets
    // Use gridConfiguration values instead of state.gridSize and gridOffsetX/Y for more accurate calculations
    const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

    gridX = Math.floor((x - gridOffsetX) / gridSize);
    gridY = Math.floor((y - gridOffsetY) / gridSize);

    // worldX/worldY should be the actual click position for door detection, not grid center
    return { gridX, gridY, worldX: x, worldY: y };
  }
};

export const checkDoorClick = (worldX, worldY, state, canvasRef, videoRef) => {
  const { doors, mapDataDimensions: mapDataDims } = state;
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  if (!doors || doors.length === 0 || !mapDataDims) return null;

  const canvas = canvasRef.current;
  const video = videoRef?.current;
  if (!canvas) return null;

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;

  // In Free Grid mode, calculate effective grid size based on canvas scale
  const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
  let effectiveGridSize = gridSize;

  if (isFreeGrid) {
    const mapWidth = mapDataDims.width;
    const mapHeight = mapDataDims.height;
    const scaleX = canvasWidth / mapWidth;
    const scaleY = canvasHeight / mapHeight;
    const scale = Math.min(scaleX, scaleY);
    effectiveGridSize = gridSize * scale;
  }

  // Use scaled icon size for click detection
  const iconScale = state.settings.doorIconScale || 1.0;
  const iconSize = effectiveGridSize * 0.4 * iconScale;
  // Make the click radius slightly larger than the visual icon for easier clicking
  const clickRadius = (iconSize / 2) * 1.2;

  for (const door of doors) {
    if (!door.c || door.c.length !== 4) continue;

    const [x1, y1, x2, y2] = door.c;

    let p1, p2;
    if (isFreeGrid) {
      p1 = transformMapCoordsToCanvasFreeGrid(x1, y1, mapDataDims, canvasWidth, canvasHeight, video, state.gridConfiguration);
      p2 = transformMapCoordsToCanvasFreeGrid(x2, y2, mapDataDims, canvasWidth, canvasHeight, video, state.gridConfiguration);
    } else {
      p1 = transformMapCoordsToCanvas(x1, y1, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      p2 = transformMapCoordsToCanvas(x2, y2, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
    }

    const centerX = (p1.x + p2.x) / 2;
    const centerY = (p1.y + p2.y) / 2;

    const dx = worldX - centerX;
    const dy = worldY - centerY;
    const distSquared = dx * dx + dy * dy;

    if (distSquared <= clickRadius * clickRadius) {
      return door;
    }
  }

  return null;
};

/**
 * Check if a click position is within a large creature's occupied area
 * @param {number} gridX - Click grid X position
 * @param {number} gridY - Click grid Y position
 * @param {Object} entity - The entity to check
 * @returns {boolean} - True if the click is within the entity's occupied area
 */
export const isClickWithinLargeCreature = (gridX, gridY, entity) => {
  if (!entity || !entity.size) return false;

  // Get size occupation for the entity
  const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // If creature only occupies 1 square, use standard check
  if (occupationWidth <= 1 && occupationHeight <= 1) {
    return gridX === entity.gridX && gridY === entity.gridY;
  }

  // For large creatures, check if click is within the occupied area
  const minX = entity.gridX;
  const maxX = entity.gridX + occupationWidth - 1;
  const minY = entity.gridY;
  const maxY = entity.gridY + occupationHeight - 1;

  return gridX >= minX && gridX <= maxX && gridY >= minY && gridY <= maxY;
};

/**
 * Check if a world position is within a token's visual bounds
 * This function checks if a click position (in world coordinates) is within the visual token area
 * @param {number} worldX - Click world X position
 * @param {number} worldY - Click world Y position
 * @param {Object} entity - The entity to check
 * @param {Object} state - Game state for grid configuration
 * @returns {boolean} - True if the click is within the token's visual bounds
 */
export const isClickWithinTokenBounds = (worldX, worldY, entity, state) => {
  if (!entity) return false;

  // Default to Medium size if entity doesn't have size property
  const entitySize = entity.size || 'M';

  // Get size information for the entity
  const sizeScale = entity.sizeScale || getSizeScale(entitySize) || 1.0;
  const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entitySize);

  // Get grid configuration
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  // Calculate token position (center of occupied space)
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  const tokenCenterX = gridOffsetX + entity.gridX * gridSize + (occupationWidth * gridSize) / 2;
  const tokenCenterY = gridOffsetY + entity.gridY * gridSize + (occupationHeight * gridSize) / 2;

  // Calculate token size based on the same logic as drawToken
  const shouldDrawRing = entity.isPlayer
    ? (state.settings.playerRingDisplay || 'colored') !== 'none'
    : (state.settings.enemyRingDisplay || 'red') !== 'none';

  const baseTokenSize = shouldDrawRing ? gridSize * 0.85 : gridSize * 0.94;
  const tokenSize = baseTokenSize * sizeScale;
  const tokenRadius = tokenSize / 2;

  // Check if the click is within the token's circular bounds
  const dx = worldX - tokenCenterX;
  const dy = worldY - tokenCenterY;
  const distanceSquared = dx * dx + dy * dy;
  const radiusSquared = tokenRadius * tokenRadius;

  return distanceSquared <= radiusSquared;
};

/**
 * Check if a world position is within a floor item cache's bounds
 * Works with both cache objects { gridX, gridY, items } and legacy individual items { gridX, gridY }
 * @param {number} worldX - Click world X position
 * @param {number} worldY - Click world Y position
 * @param {Object} cacheOrItem - The floor item cache or legacy floor item to check
 * @param {Object} state - Game state for grid configuration
 * @returns {boolean} - True if the click is within the cache's bounds
 */
export const isClickWithinFloorItemBounds = (worldX, worldY, cacheOrItem, state) => {
  if (!cacheOrItem) return false;

  // Get grid configuration
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  // Floor item caches are centered in their grid square (matching drawFloorItems)
  const itemCenterX = gridOffsetX + cacheOrItem.gridX * gridSize + gridSize / 2;
  const itemCenterY = gridOffsetY + cacheOrItem.gridY * gridSize + gridSize / 2;

  // Hit area radius (matches icon size in drawFloorItems)
  const itemRadius = (gridSize * 0.7) / 2;

  // Check if the click is within the item's circular area
  const dx = worldX - itemCenterX;
  const dy = worldY - itemCenterY;
  const distanceSquared = dx * dx + dy * dy;
  const radiusSquared = itemRadius * itemRadius;

  return distanceSquared <= radiusSquared;
};

export const constrainPan = (panX, panY, zoom, canvasRef) => {
  const canvas = canvasRef.current;
  if (!canvas || zoom <= 1.0) return { x: 0, y: 0 };

  // When zoomed in, we want to allow panning but keep the content visible.
  // The content (grid) at zoom 1.0 fills the canvas.
  // At higher zoom, we're viewing a portion of that content.

  // The viewable area at current zoom is: canvas.width/zoom x canvas.height/zoom
  // We can pan so that any part of the original content is visible, but we can't
  // pan so far that we see empty space beyond the content edges.

  // Maximum pan in negative direction: the right/bottom edge of content stays at right/bottom of canvas
  // Content size at zoom 1.0 = canvas size
  // At current zoom, content appears as canvas.width*zoom x canvas.height*zoom
  // To keep right edge of content at right edge of canvas: panX = canvas.width - canvas.width*zoom
  const minPanX = canvas.width * (1 - zoom);
  const minPanY = canvas.height * (1 - zoom);

  // Maximum pan in positive direction: the left/top edge of content stays at left/top of canvas
  const maxPanX = 0;
  const maxPanY = 0;

  const constrainedX = Math.max(minPanX, Math.min(maxPanX, panX));
  const constrainedY = Math.max(minPanY, Math.min(maxPanY, panY));

  return { x: constrainedX, y: constrainedY };
};
