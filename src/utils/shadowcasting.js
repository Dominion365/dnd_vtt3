/**
 * Grid field-of-view calculation using recursive shadowcasting.
 * Supports multiple vision sources and returns keys in "x,y" format.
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

export function calculateVisibility(visionSources, isBlockedFn = null) {
  const visibleCells = new Set();
  const isBlocked = isBlockedFn || (() => false);

  if (!visionSources || visionSources.length === 0) {
    return visibleCells;
  }

  const setVisible = (x, y) => {
    if (Number.isInteger(x) && Number.isInteger(y)) {
      visibleCells.add(`${x},${y}`);
    }
  };

  const castLight = (originX, originY, row, startSlope, endSlope, radius, transform) => {
    if (startSlope < endSlope) return;

    const radiusSq = radius * radius;
    let nextStartSlope = startSlope;

    for (let distance = row; distance <= radius; distance++) {
      let blocked = false;
      const deltaY = -distance;

      for (let deltaX = -distance; deltaX <= 0; deltaX++) {
        const currentX = originX + deltaX * transform.xx + deltaY * transform.xy;
        const currentY = originY + deltaX * transform.yx + deltaY * transform.yy;
        const leftSlope = (deltaX - 0.5) / (deltaY + 0.5);
        const rightSlope = (deltaX + 0.5) / (deltaY - 0.5);

        if (startSlope < rightSlope) continue;
        if (endSlope > leftSlope) break;

        if (deltaX * deltaX + deltaY * deltaY <= radiusSq) {
          setVisible(currentX, currentY);
        }

        const currentBlocked = isBlocked(currentX, currentY);
        if (blocked) {
          if (currentBlocked) {
            nextStartSlope = rightSlope;
            continue;
          }
          blocked = false;
          startSlope = nextStartSlope;
        } else if (currentBlocked && distance < radius) {
          blocked = true;
          castLight(originX, originY, distance + 1, startSlope, leftSlope, radius, transform);
          nextStartSlope = rightSlope;
        }
      }

      if (blocked) break;
    }
  };

  visionSources.forEach(source => {
    const originX = Math.floor(source.originGridX);
    const originY = Math.floor(source.originGridY);
    const radius = Math.max(0, Math.floor(source.visionRangeGrid || 0));

    if (!Number.isFinite(originX) || !Number.isFinite(originY)) {
      console.warn('[FOV] Vision source missing grid coordinates:', source);
      return;
    }

    setVisible(originX, originY);
    if (radius === 0) return;

    OCTANTS.forEach(transform => {
      castLight(originX, originY, 1, 1, 0, radius, transform);
    });
  });

  return visibleCells;
}
