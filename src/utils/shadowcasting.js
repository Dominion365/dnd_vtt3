/**
 * Fog of War / Field of View Calculation using Recursive Shadowcasting.
 * Supports multiple vision sources.
 */

const OCTANTS = [
  { xx: 1, xy: 0, yx: 0, yy: 1 },
  { xx: 0, xy: 1, yx: 1, yy: 0 },
  { xx: 0, xy: -1, yx: 1, yy: 0 },
  { xx: -1, xy: 0, yx: 0, yy: 1 },
  { xx: -1, xy: 0, yx: 0, yy: -1 },
  { xx: 0, xy: -1, yx: -1, yy: 0 },
  { xx: 0, xy: 1, yx: -1, yy: 0 },
  { xx: 1, xy: 0, yx: 0, yy: -1 },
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

      const gridXInt = Math.floor(worldX);
      const gridYInt = Math.floor(worldY);

      // Reveal all cells within vision range. The renderer will handle map-edge clipping.
      // This removes the "hidden vision wall" that was preventing tokens from seeing margins.
      _setVisible(gridXInt, gridYInt);

      // Check if cell is blocked by custom blocking function
      // If outside the formal grid bounds, assume it's NOT blocked unless it's in the sight grid
      const isCurrentBlocked = _isBlockedFn ? _isBlockedFn(gridXInt, gridYInt) : false;

      if (isCurrentBlocked) {
        if (!prevRowBlocked) {
          const nextStartSlope = _getSlope(col - 0.5, row + 0.5);
          if (nextStartSlope < newStartSlope) {
            _scanOctant(col + 1, transform, newStartSlope, nextStartSlope, originX, originY, rangeSq, mapDimensions, gridConfiguration);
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