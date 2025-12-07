import { transformMapCoordsToCanvas, transformMapCoordsToCanvasFreeGrid } from '../../utils/mapLoader';

export const getGridPosition = (clientX, clientY, state, canvasRef, videoRef = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let x = (clientX - rect.left - state.panOffsetX) / state.zoomScale;
    let y = (clientY - rect.top - state.panOffsetY) / state.zoomScale;

    // Adjust for 180° rotation
    if (state.battlemapRotation === 180) {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      x = centerX - (x - centerX);
      y = centerY - (y - centerY);
    }

    let gridX, gridY;
    const isFreeGrid = state.settings.physicalGridSize === 'freegrid';

    if (isFreeGrid) {
      // Free Grid mode: use the grid configuration that's already computed by the resize handler
      // The canvas coordinates (x, y) need to be mapped to the grid system using the grid configuration
      // Use the grid offset and grid cell size from the configuration
      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
      const gridOffsetX = state.gridConfiguration?.gridOffsetX || 0;
      const gridOffsetY = state.gridConfiguration?.gridOffsetY || 0;

      // Calculate grid position using the configured grid size and offset
      gridX = Math.floor((x - gridOffsetX) / gridSize);
      gridY = Math.floor((y - gridOffsetY) / gridSize);

      // worldX/worldY should be the actual click position for door detection, not grid center
      return { gridX, gridY, worldX: x, worldY: y };
    } else {
      // Standard mode: use map grid offsets
      // Use gridConfiguration values instead of state.gridSize and gridOffsetX/Y for more accurate calculations
      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
      const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
      const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

      gridX = Math.floor((x - gridOffsetX) / gridSize);
      gridY = Math.floor((y - gridOffsetY) / gridSize);

      // worldX/worldY should be the actual click position for door detection, not grid center
      return { gridX, gridY, worldX: x, worldY: y };
    }
};

export const checkDoorClick = (worldX, worldY, state, canvasRef, videoRef) => {
    const { doors, mapDataDimensions: mapDataDims } = state;
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
    const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
    const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

    if (!doors || doors.length === 0 || !mapDataDims) return null;

    const canvas = canvasRef.current;
    const video = videoRef.current;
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

      const p1 = isFreeGrid
        ? transformMapCoordsToCanvasFreeGrid(x1, y1, mapDataDims, canvasWidth, canvasHeight, video)
        : transformMapCoordsToCanvas(x1, y1, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);
      const p2 = isFreeGrid
        ? transformMapCoordsToCanvasFreeGrid(x2, y2, mapDataDims, canvasWidth, canvasHeight, video)
        : transformMapCoordsToCanvas(x2, y2, mapDataDims, gridSize, gridOffsetX, gridOffsetY, state.gridConfiguration);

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

export const constrainPan = (panX, panY, zoom, canvasRef) => {
    const canvas = canvasRef.current;
    if (!canvas || zoom <= 1.0) return { x: 0, y: 0 };

    // Calculate the scaled content dimensions
    const scaledWidth = canvas.width * zoom;
    const scaledHeight = canvas.height * zoom;

    // Calculate maximum pan offsets to keep content visible
    // Pan is limited so that at least the canvas area is filled with content
    const maxPanX = 0;
    const minPanX = canvas.width - scaledWidth;
    const maxPanY = 0;
    const minPanY = canvas.height - scaledHeight;

    const constrainedX = Math.max(minPanX, Math.min(maxPanX, panX));
    const constrainedY = Math.max(minPanY, Math.min(maxPanY, panY));

    return { x: constrainedX, y: constrainedY };
};
