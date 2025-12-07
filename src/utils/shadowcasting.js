/**
 * Fog of War / Field of View Calculation using Recursive Shadowcasting.
 * Supports multiple vision sources.
 */

const OCTANTS = [
  { xx:  1, xy:  0, yx:  0, yy:  1 },
  { xx:  0, xy:  1, yx:  1, yy:  0 },
  { xx:  0, xy: -1, yx:  1, yy:  0 },
  { xx: -1, xy:  0, yx:  0, yy:  1 },
  { xx: -1, xy:  0, yx:  0, yy: -1 },
  { xx:  0, xy: -1, yx: -1, yy:  0 },
  { xx:  0, xy:  1, yx: -1, yy:  0 },
  { xx:  1, xy:  0, yx:  0, yy: -1 },
];

let _visibleCells;
let _isBlockedFn;
let _wallData = null;
let _mapDimensions = null;

export function calculateVisibility(visionSources, isBlockedFn = null, wallData = null, mapDimensions = null, gridConfiguration = null) {
  _visibleCells = new Set();
  _isBlockedFn = isBlockedFn;
  _wallData = wallData;
  _mapDimensions = mapDimensions;

  if (!visionSources || visionSources.length === 0) {
    return _visibleCells;
  }

  visionSources.forEach(source => {
    const { originGridX, originGridY, visionRangeGrid } = source;

    if (originGridX === undefined || originGridY === undefined) {
      console.warn('[FOV] Vision source missing grid coordinates:', source);
      return;
    }

    if (visionRangeGrid <= 0) {
      _setVisible(originGridX, originGridY);
      return;
    }

    const rangeSq = visionRangeGrid * visionRangeGrid;
    _setVisible(originGridX, originGridY);

    for (let i = 0; i < 8; i++) {
      _scanOctant(1, OCTANTS[i], 1.0, 0.0, originGridX, originGridY, rangeSq, mapDimensions, gridConfiguration);
    }
  });

  return _visibleCells;
}

/**
 * Check if a grid cell is blocked by walls
 * @param {number} gridX - Grid X coordinate
 * @param {number} gridY - Grid Y coordinate
 * @returns {boolean} True if blocked by walls
 */
function _isCellBlockedByWalls(gridX, gridY) {
  if (!_wallData || !Array.isArray(_wallData) || _wallData.length === 0) {
    return false;
  }

  const sightBlockingWalls = _wallData.filter(wall => {
    const isDoor = wall.door === 1 || wall.door === 2;
    const isClosedOrLocked = wall.ds === 0 || wall.ds === 2;
    const blocksSight = wall.sight === 20;

    if (isDoor) {
      return isClosedOrLocked;
    } else {
      return blocksSight;
    }
  });

  // Check if any wall blocks this grid cell
  for (const wall of sightBlockingWalls) {
    if (!wall.c || wall.c.length !== 4) continue;

    const [wx1, wy1, wx2, wy2] = wall.c;
    
    // Simple check: if wall is very close to this grid cell center, consider it blocking
    // For more precision, we'd need proper line-polygon intersection, but this is a simplified approach
    const cellCenterX = gridX + 0.5;
    const cellCenterY = gridY + 0.5;
    
    // Check distance from cell center to wall line
    const distance = _distanceToLineSegment(cellCenterX, cellCenterY, wx1, wy1, wx2, wy2);
    
    // If wall is very close to cell center, consider it blocking
    if (distance < 0.3) {
      return true;
    }
  }

  return false;
}

/**
 * Calculate distance from point to line segment
 */
function _distanceToLineSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) {
    // Line is a point
    return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
  }
  
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  const projectionX = x1 + t * dx;
  const projectionY = y1 + t * dy;
  
  return Math.sqrt((px - projectionX) ** 2 + (py - projectionY) ** 2);
}

function _scanOctant(depth, transform, startSlope, endSlope, originX, originY, rangeSq, mapDimensions = null, gridConfiguration = null) {
  const { xx, xy, yx, yy } = transform;
  let prevRowBlocked = false;
  let newStartSlope = startSlope;

  for (let col = depth; col * col <= rangeSq; col++) {
    let processedCellInCol = false;

    const minY = col * endSlope - 1e-6;
    const maxY = col * startSlope + 1e-6;

    const minRow = Math.max(0, Math.ceil(minY));
    const maxRow = Math.floor(maxY);

    if (minRow > maxRow) {
      continue;
    }

    for (let row = maxRow; row >= minRow; row--) {
      processedCellInCol = true;

      const distSq = col * col + row * row;
      if (distSq > rangeSq) {
        continue;
      }

      const worldX = originX + col * xx + row * xy;
      const worldY = originY + col * yx + row * yy;

      // Check if the calculated coordinates are within grid bounds
      // Use gridConfiguration if available, otherwise fall back to mapDimensions
      let gridWidth, gridHeight;
      if (gridConfiguration && gridConfiguration.gridColumns && gridConfiguration.gridRows) {
        gridWidth = gridConfiguration.gridColumns;
        gridHeight = gridConfiguration.gridRows;
      } else if (mapDimensions && mapDimensions.width && mapDimensions.height) {
        gridWidth = mapDimensions.width;
        gridHeight = mapDimensions.height;
      } else {
        // If neither is available, skip the boundary check
        gridWidth = null;
        gridHeight = null;
      }
       
      if (gridWidth !== null && gridHeight !== null) {
        if (worldX < 0 || worldX >= gridWidth || worldY < 0 || worldY >= gridHeight) {
          continue; // Skip if outside grid bounds
        }
      }

      _setVisible(worldX, worldY);

      // Check if cell is blocked by walls or by custom blocking function
      const isBlockedByCustomFn = _isBlockedFn ? _isBlockedFn(worldX, worldY) : false;
      const isBlockedByWalls = _isCellBlockedByWalls(worldX, worldY);
      const isCurrentBlocked = isBlockedByCustomFn || isBlockedByWalls;

      if (isCurrentBlocked) {
        if (!prevRowBlocked) {
          const nextStartSlope = _getSlope(col - 0.5, row + 0.5);
          if (nextStartSlope < newStartSlope) {
            _scanOctant(col + 1, transform, newStartSlope, nextStartSlope, originX, originY, rangeSq, mapDimensions);
          }
        }
        prevRowBlocked = true;
        newStartSlope = _getSlope(col + 0.5, row + 0.5);
      } else {
        if (prevRowBlocked) {
          newStartSlope = _getSlope(col - 0.5, row - 0.5);
        }
        prevRowBlocked = false;
      }
    }

    if (prevRowBlocked) {
      break;
    }

    if (!processedCellInCol) {
      break;
    }
  }
}

function _getSlope(x, y) {
  if (x === 0) {
    return Infinity;
  }
  return y / x;
}

function _setVisible(x, y) {
  if (Number.isInteger(x) && Number.isInteger(y)) {
    _visibleCells.add(`${x},${y}`);
  }
}