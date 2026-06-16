/**
 * Sight Grid Utilities
 * Centralized logic for calculating the sight blocking grid used by shadowcasting
 */

/**
 * Calculate the sight blocking grid for a map
 * @param {Array} mapWalls - Walls from the map JSON
 * @param {Array} customWalls - Walls drawn by the user
 * @param {Object} gridConfig - Current grid configuration
 * @param {Object} dimensions - Map data dimensions
 * @param {Function} wallBlocksSightFn - Function to check if a wall blocks sight
 * @returns {Map} A map of "x,y" -> boolean
 */
export function calculateSightBlockingGrid(mapWalls, customWalls, gridConfig, dimensions, wallBlocksSightFn) {
    const sightBlockingGrid = new Map();
    if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) return sightBlockingGrid;

    const gridColumns = gridConfig.gridColumns;
    const gridRows = gridConfig.gridRows;

    // Initialize all cells as not blocked
    for (let y = 0; y < gridRows; y++) {
        for (let x = 0; x < gridColumns; x++) {
            sightBlockingGrid.set(`${x},${y}`, false);
        }
    }

    const allWalls = [...(mapWalls || []), ...(customWalls || [])];
    const sightBlockingWalls = allWalls.filter(wallBlocksSightFn);

    if (!sightBlockingWalls.length) return sightBlockingGrid;

    // Determine coordinate transformation parameters
    let mapWidth, mapHeight, minX = 0, minY = 0, paddingX = 0, paddingY = 0;

    if (dimensions) {
        const padding = dimensions.padding || 0;
        paddingX = (dimensions.width || 0) * padding;
        paddingY = (dimensions.height || 0) * padding;

        if (dimensions.wallExtents) {
            minX = dimensions.wallExtents.minX;
            minY = dimensions.wallExtents.minY;
            mapWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
            mapHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;
        } else {
            mapWidth = dimensions.width || 1920;
            mapHeight = dimensions.height || 1080;
        }
    } else {
        mapWidth = gridConfig.mapPixelWidth || 1920;
        mapHeight = gridConfig.mapPixelHeight || 1080;
    }

    // Determine virtual grid boundaries based on the actual map image dimensions.
    // This allows us to track sight blocking even in areas that fall outside the defined grid.
    const virtualMinX = -Math.ceil((paddingX + minX) / (mapWidth / gridColumns));
    const virtualMaxX = gridColumns + Math.ceil((mapWidth - (paddingX + minX)) / (mapWidth / gridColumns));
    const virtualMinY = -Math.ceil((paddingY + minY) / (mapHeight / gridRows));
    const virtualMaxY = gridRows + Math.ceil((mapHeight - (paddingY + minY)) / (mapHeight / gridRows));

    sightBlockingWalls.forEach(wall => {
        if (!wall.c || wall.c.length !== 4) return;

        const [x0, y0, x1, y1] = wall.c;

        // Convert wall coordinates (map pixels) to grid cells
        // mapX -> adjusted (minus padding) -> relative (minus minX) -> grid index
        const gridX0 = Math.floor(((x0 - paddingX - minX) / mapWidth) * gridColumns);
        const gridY0 = Math.floor(((y0 - paddingY - minY) / mapHeight) * gridRows);
        const gridX1 = Math.floor(((x1 - paddingX - minX) / mapWidth) * gridColumns);
        const gridY1 = Math.floor(((y1 - paddingY - minY) / mapHeight) * gridRows);

        // Use Bresenham's line algorithm to mark all cells along the wall
        let x = gridX0;
        let y = gridY0;
        const dx = Math.abs(gridX1 - gridX0);
        const dy = Math.abs(gridY1 - gridY0);
        const sx = gridX0 < gridX1 ? 1 : -1;
        const sy = gridY0 < gridY1 ? 1 : -1;
        let err = dx - dy;

        // Limit iterations to prevent infinite loops from invalid coordinates
        let iterations = 0;
        // Provide a generous limit that covers the entire possible virtual space
        const maxIterations = (gridColumns + gridRows) * 10;

        while (iterations < maxIterations) {
            // Allow storing coordinates outside the formal [0, gridColumns) range
            // but keep them within reasonable "virtual map" bounds to prevent explosion.
            if (x >= virtualMinX && x <= virtualMaxX && y >= virtualMinY && y <= virtualMaxY) {
                sightBlockingGrid.set(`${x},${y}`, true);
            }

            if (x === gridX1 && y === gridY1) break;

            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x += sx;
            }
            if (e2 < dx) {
                err += dx;
                y += sy;
            }
            iterations++;
        }
    });

    return sightBlockingGrid;
}
