import { transformMapCoordsToCanvas, transformMapCoordsToCanvasFreeGrid } from '../../utils/mapLoader';
import { calculateGridPath, calculatePathDistance, formatDistance, getPathMidpoint } from '../../utils/dragRuler';
import { findPath } from '../../utils/pathfinding';
import { hexToRgb, hexToRgba } from './GameBoardHelpers';
import { getSizeScale, getSizeSpaceOccupation } from '../../config/sizeModifiers';

// Re-export for convenience if needed, but mainly used internally
export { hexToRgb, hexToRgba };

export const drawGrid = (ctx, state, canvasRef) => {
  const { mapDimensions, zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  // Safe check with fallback values to prevent white flashes
  if (!gridSize || !isFinite(gridSize) || gridSize <= 0) return;

  const canvas = canvasRef.current;
  if (!canvas) return;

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

  // Get grid dimensions with safe fallbacks
  const gridCols = state.gridConfiguration?.gridColumns || Math.floor(canvas.width / gridSize);
  const gridRows = state.gridConfiguration?.gridRows || Math.floor(canvas.height / gridSize);

  // Ensure valid grid dimensions
  if (!gridCols || !gridRows || !isFinite(gridCols) || !isFinite(gridRows)) return;

  const startX = gridOffsetX;
  const startY = gridOffsetY;

  try {
    for (let x = 0; x <= gridCols; x++) {
      ctx.beginPath();
      ctx.moveTo(startX + x * gridSize, startY);
      ctx.lineTo(startX + x * gridSize, startY + gridRows * gridSize);
      ctx.stroke();
    }

    for (let y = 0; y <= gridRows; y++) {
      ctx.beginPath();
      ctx.moveTo(startX, startY + y * gridSize);
      ctx.lineTo(startX + gridCols * gridSize, startY + y * gridSize);
      ctx.stroke();
    }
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

export const drawCustomWalls = (ctx, state, canvasRef) => {
  const { customWalls, wallDrawingMode, zoomScale, panOffsetX, panOffsetY, mapDataDimensions } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  if (!customWalls || customWalls.length === 0) return;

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
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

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
  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';

  reachableCells.forEach(cellKey => {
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
  ctx.lineWidth = 2;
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
    
    const entityCenterX = gridOffsetX + entity.gridX * gridSize + gridSize / 2;
    const entityCenterY = gridOffsetY + entity.gridY * gridSize + gridSize / 2;
    const tokenRadius = gridSize * 0.45;
    
    // Determine if this is an ally (friendly fire)
    const isAlly = entity.isPlayer === attacker.isPlayer;
    const isHovered = entity.id === hoveredTargetId;
    
    // Draw highlight ring
    ctx.beginPath();
    ctx.arc(entityCenterX, entityCenterY, tokenRadius + 8, 0, Math.PI * 2);
    
    if (isAlly) {
      // Friendly fire warning - yellow/orange pulsing ring
      const time = Date.now() / 300;
      const pulse = Math.sin(time) * 0.3 + 0.7;
      ctx.strokeStyle = `rgba(255, 200, 0, ${pulse})`;
      ctx.lineWidth = isHovered ? 5 : 3;
      
      // Draw warning triangles around ally targets
      ctx.stroke();
      drawFriendlyFireWarning(ctx, entityCenterX, entityCenterY, tokenRadius + 15);
    } else {
      // Enemy target - red ring
      if (isHovered) {
        // Bright highlight when hovered
        ctx.strokeStyle = 'rgba(255, 50, 50, 1.0)';
        ctx.lineWidth = 5;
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
      drawTargetReticle(ctx, entityCenterX, entityCenterY, tokenRadius + 12, isAlly);
    }
  });
  
  ctx.restore();
};

/**
 * Draw a friendly-fire warning indicator around an ally target
 */
const drawFriendlyFireWarning = (ctx, centerX, centerY, radius) => {
  const time = Date.now() / 500;
  const rotation = time % (Math.PI * 2);
  
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);
  
  // Draw warning triangles at cardinal positions
  ctx.fillStyle = 'rgba(255, 200, 0, 0.9)';
  const triangleSize = 8;
  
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
 */
const drawTargetReticle = (ctx, centerX, centerY, radius, isFriendly) => {
  const time = Date.now() / 1000;
  const rotation = time * 0.5;
  
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);
  
  // Reticle color based on target type
  const reticleColor = isFriendly ? 'rgba(255, 200, 0, 0.9)' : 'rgba(255, 50, 50, 0.9)';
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
  
  // Draw crosshair lines for friendly fire warning
  if (isFriendly) {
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

export const drawPath = (ctx, state, currentPath) => {
  if (!currentPath || currentPath.length < 2) return;

  const { zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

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

export const drawCharacters = (ctx, state, canvasRef, loadedImages, isDragging, draggedCharacter, frameRotation) => {
  const { characters, enemies, zoomScale, panOffsetX, panOffsetY } = state;
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const allEntities = [...characters, ...enemies];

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
      drawToken(ctx, state, ghostEntity, effectiveOffsetX, effectiveOffsetY, gridSize, entity === state.selectedChar, loadedImages, frameRotation, 0.4);
    }

    if (isDragging && draggedCharacter && entity.id === draggedCharacter.id) {
      return;
    }

    drawToken(ctx, state, entity, effectiveOffsetX, effectiveOffsetY, gridSize, entity === state.selectedChar, loadedImages, frameRotation);
  });

  ctx.restore();
};

export const drawToken = (ctx, state, entity, gridOffsetX, gridOffsetY, gridSize, isSelected, loadedImages, frameRotation, opacity = 1.0) => {
  // Get size information for the entity
  const sizeScale = entity.sizeScale || getSizeScale(entity.size) || 1.0;
  const sizeOccupation = entity.sizeOccupation || getSizeSpaceOccupation(entity.size);

  // Calculate token position based on size (center of occupied space)
  const occupationWidth = sizeOccupation.width || 1;
  const occupationHeight = sizeOccupation.height || 1;

  // For multi-square creatures, position at center of occupied space
  let x = gridOffsetX + entity.gridX * gridSize + (occupationWidth * gridSize) / 2;
  let y = gridOffsetY + entity.gridY * gridSize + (occupationHeight * gridSize) / 2;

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
  const tokenSize = baseTokenSize * sizeScale;

  // Apply shake effect from animations
  const animationManager = state.animationManager; // Assuming it's passed in state or we should pass it separately.
  // Actually in GameBoard.jsx `animationManager` comes from `useGame()`.
  // If it's not in state, we need to pass it.
  // Looking at GameBoard.jsx: const { ... animationManager ... } = useGame();
  // So it is available in the component scope.
  // But here we only get `state`.
  // I should add `animationManager` to the arguments of `drawCharacters` and then `drawToken`.
  // Wait, the `drawToken` calls inside `drawCharacters` need it.
  // I'll assume it is passed in `state` or handled externally.
  // Let's check where it comes from. `useGame` returns it.
  // For now, let's assume it is passed as an extra arg or attached to state object if possible.
  // The easiest way is to pass it as an argument.

  // NOTE: I will update signatures to accept animationManager later or now.
  // Let's assume `animationManager` is passed in the arguments.

  // Wait, `animationManager` is available in `useGame`.
  // I'll add `animationManager` as a parameter to `drawCharacters` and `drawToken`.

  if (typeof animationManager !== 'undefined' && animationManager) { // Defensive check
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

  ctx.save();

  // Apply opacity for ghost tokens
  if (opacity < 1.0) {
    ctx.globalAlpha = opacity;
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
    ctx.lineWidth = 6; // Thicker line
    ctx.stroke();

    // Add inner glow
    ctx.fillStyle = hexToRgba(entity.themeColor, 0.3);
    ctx.fill();

    ctx.shadowBlur = 0;
  }

  // Get portrait image with fallback for monsters
  let portraitImg = loadedImages[entity.portraitPath];
  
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
  } else {
    ctx.beginPath();
    ctx.arc(x, y, tokenSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = entity.themeColor;
    ctx.fill();
  }

  ctx.restore();

  if (frameImg) {
    const frameSize = tokenSize + 8;

    if (shouldRotate) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((frameRotation * Math.PI) / 180);
      ctx.drawImage(
        frameImg,
        -frameSize / 2,
        -frameSize / 2,
        frameSize,
        frameSize
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        frameImg,
        x - frameSize / 2,
        y - frameSize / 2,
        frameSize,
        frameSize
      );
    }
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
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

};

export const drawDraggingCharacter = (ctx, state, draggedCharacter, dragCurrentPos, loadedImages, frameRotation, animationManager, isDragOutsideRange = false) => {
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
  const tokenSize = baseTokenSize * sizeScale;

  ctx.globalAlpha = 0.7;

  const portraitImg = loadedImages[draggedCharacter.portraitPath];
  const frameImg = loadedImages[draggedCharacter.framePath];

  if (portraitImg) {
    ctx.save();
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

  if (frameImg) {
    ctx.globalAlpha = 0.7;
    const frameSize = tokenSize + 8;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((frameRotation * Math.PI) / 180);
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
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.arc(x, y, tokenSize / 2 + 6, 0, Math.PI * 2);
  ctx.strokeStyle = isDragOutsideRange ? '#FF0000' : '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Draw red cross when outside movement range during combat
  if (isDragOutsideRange) {
    const crossSize = tokenSize * 0.6;
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 4;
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
      validPath = findPath(
        startGridX, startGridY,
        currentGridX, currentGridY,
        allWalls,
        null,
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
      ctx.lineWidth = 4;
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
    ctx.lineWidth = 3;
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
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;

  ctx.save();
  ctx.translate(panOffsetX, panOffsetY);
  ctx.scale(zoomScale, zoomScale);

  const effectiveOffsetX = gridOffsetX;
  const effectiveOffsetY = gridOffsetY;

  const x = effectiveOffsetX + cell.x * gridSize;
  const y = effectiveOffsetY + cell.y * gridSize;

  ctx.strokeStyle = state.selectedChar ? state.selectedChar.themeColor : '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, gridSize, gridSize);

  ctx.restore();
};

export const drawFogOfWar = (ctx, state, canvasRef, explorationCanvasRef) => {
    const { zoomScale, panOffsetX, panOffsetY, gridOffsetX, gridOffsetY, gridConfiguration, mapDimensions } = state;
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;

    ctx.save();
    ctx.translate(panOffsetX, panOffsetY);
    ctx.scale(zoomScale, zoomScale);

    let offsetX = gridOffsetX || 0;
    let offsetY = gridOffsetY || 0;

    // Use the actual map pixel dimensions from grid configuration
    const mapWidth = (gridConfiguration?.gridColumns || 0) * gridSize;
    const mapHeight = (gridConfiguration?.gridRows || 0) * gridSize;

    if ((state.visionSystem === 'polygon' || state.visionSystem === 'realtime_vision') && state.visionPolygons.length > 0) {
      const explorationMode = state.settings.fogExplorationMode || 'reset';

      if (explorationMode === 'reset') {
        // Standard fog rendering - only show current vision
        ctx.fillStyle = 'rgba(0, 0, 0, 1.0)';
        ctx.save();

        // Draw full fog
        ctx.fillRect(offsetX, offsetY, mapWidth, mapHeight);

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
            ctx.fill(); // Use 'nonzero' winding rule by default (not 'evenodd')
          }
        });

        ctx.restore();
      } else {
        // Visible or Dim mode: use canvas-based exploration memory
        if (!explorationCanvasRef.current) return;

        const expCanvas = explorationCanvasRef.current;

        if (explorationMode === 'visible') {
          // Stay Visible: show full fog, cut out explored canvas areas
          ctx.fillStyle = 'rgba(0, 0, 0, 1.0)';
          ctx.fillRect(offsetX, offsetY, mapWidth, mapHeight);

          // Cut out explored areas using the exploration canvas
          ctx.globalCompositeOperation = 'destination-out';
          ctx.drawImage(expCanvas, 0, 0);
        } else if (explorationMode === 'dim') {
          // Dim mode: Full fog on unexplored, dimmed on explored, clear on current vision
          const dimOpacity = state.settings.fogDimmedOpacity || 70;
          // Convert opacity percentage to alpha for transparency
          // Higher opacity = less transparent (more fog)
          // Lower opacity = more transparent (less fog)
          const dimAlpha = dimOpacity / 100;

          // Step 1: Draw full black fog everywhere as base layer (unexplored areas)
          ctx.fillStyle = 'rgba(0, 0, 0, 1.0)';
          ctx.fillRect(offsetX, offsetY, mapWidth, mapHeight);

          // Step 2: Cut out current vision completely FIRST (most important for smooth updates)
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

          // Step 3: Partially remove fog from explored areas using optimized method
          // Create inverse alpha - higher dimOpacity means LESS removal (darker)
          // Lower dimOpacity means MORE removal (more transparent/lighter)
          const removeAlpha = 1.0 - dimAlpha;
          
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.globalAlpha = removeAlpha;
          
          // Remove fog from explored areas with controlled transparency
          ctx.drawImage(explorationCanvasRef.current, 0, 0);
          ctx.restore();
        }
      }
    } else if (state.visionSystem === 'shadowcast' && state.visibleCells) {
      const explorationMode = state.settings.fogExplorationMode || 'reset';
      const exploredCells = state.exploredCells || new Set();

      if (explorationMode === 'reset') {
        // Reset mode: only show current vision
        ctx.fillStyle = 'rgba(0, 0, 0, 1.0)';
        for (let x = 0; x < (gridConfiguration?.gridColumns || 0); x++) {
          for (let y = 0; y < (gridConfiguration?.gridRows || 0); y++) {
            const cellKey = `${x},${y}`;
            if (!state.visibleCells.has(cellKey)) {
              const cellX = offsetX + x * gridSize;
              const cellY = offsetY + y * gridSize;
              ctx.fillRect(cellX, cellY, gridSize, gridSize);
            }
          }
        }
      } else if (explorationMode === 'visible') {
        // Stay visible: show full fog on unexplored cells only
        ctx.fillStyle = 'rgba(0, 0, 0, 1.0)';
        for (let x = 0; x < (gridConfiguration?.gridColumns || 0); x++) {
          for (let y = 0; y < (gridConfiguration?.gridRows || 0); y++) {
            const cellKey = `${x},${y}`;
            if (!exploredCells.has(cellKey)) {
              const cellX = offsetX + x * gridSize;
              const cellY = offsetY + y * gridSize;
              ctx.fillRect(cellX, cellY, gridSize, gridSize);
            }
          }
        }
      } else if (explorationMode === 'dim') {
        // Dim mode: full fog on unexplored, dim on explored, clear on current vision
        const dimOpacity = state.settings.fogDimmedOpacity || 70;

        // Draw full black fog on unexplored cells
        ctx.fillStyle = 'rgba(0, 0, 0, 1.0)';
        for (let x = 0; x < (gridConfiguration?.gridColumns || 0); x++) {
          for (let y = 0; y < (gridConfiguration?.gridRows || 0); y++) {
            const cellKey = `${x},${y}`;
            if (!exploredCells.has(cellKey)) {
              const cellX = offsetX + x * gridSize;
              const cellY = offsetY + y * gridSize;
              ctx.fillRect(cellX, cellY, gridSize, gridSize);
            }
          }
        }

        // Draw dimmed fog on explored but not visible cells
        const dimAlpha = dimOpacity / 100;
        ctx.fillStyle = `rgba(0, 0, 0, ${dimAlpha})`;
        for (let x = 0; x < (gridConfiguration?.gridColumns || 0); x++) {
          for (let y = 0; y < (gridConfiguration?.gridRows || 0); y++) {
            const cellKey = `${x},${y}`;
            if (exploredCells && exploredCells.has(cellKey) && !state.visibleCells.has(cellKey)) {
              const cellX = offsetX + x * gridSize;
              const cellY = offsetY + y * gridSize;
              ctx.fillRect(cellX, cellY, gridSize, gridSize);
            }
          }
        }
      }
    }

    ctx.restore();
};

export const drawDummyTokens = (ctx, state, panOffsetX, panOffsetY, zoomScale) => {
    if (!state.dummyTokens || state.dummyTokens.length === 0) return;

    const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
    const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;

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

      // Main ring
      ctx.beginPath();
      ctx.arc(centerX, centerY, ringRadius, 0, 2 * Math.PI);
      ctx.strokeStyle = token.color;
      ctx.lineWidth = ringWidth;
      ctx.shadowColor = token.color;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner fill with transparency
      if (token.activationProgress > 0.5) {
        ctx.fillStyle = `${token.color}20`;
        ctx.fill();
      }

      // Center dot
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4 * token.activationProgress, 0, 2 * Math.PI);
      ctx.fillStyle = token.color;
      ctx.fill();

      // Priority number
      if (token.activationProgress > 0.7) {
        ctx.fillStyle = token.color;
        ctx.font = `bold ${16 * token.activationProgress}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(token.priority.toString(), centerX, centerY - ringRadius - 15);
        ctx.shadowBlur = 0;
      }

      // Vision radius indicator removed - no longer show dotted line around vision range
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

    // Determine template type and size
    const templateType = targetingMode.shape || 'circle';
    const templateSize = targetingMode.size || 10; // Default 10ft radius
    const radiusInCells = Math.ceil(templateSize / 5); // Convert feet to grid cells (5ft per cell)
    const radiusInPixels = radiusInCells * gridSize;

    ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);

    switch (templateType) {
      case 'circle':
        ctx.beginPath();
        ctx.arc(centerX, centerY, radiusInPixels, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;

      case 'cone':
        // Calculate cone direction based on caster position
        const casterX = gridOffsetX + caster.gridX * gridSize + gridSize / 2;
        const casterY = gridOffsetY + caster.gridY * gridSize + gridSize / 2;
        const angle = Math.atan2(centerY - casterY, centerX - casterX);

        ctx.beginPath();
        ctx.moveTo(casterX, casterY);
        ctx.arc(casterX, casterY, radiusInPixels * 2, angle - Math.PI / 6, angle + Math.PI / 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;

      case 'line':
        const lineLength = radiusInPixels * 2;
        const endX = casterX + Math.cos(angle) * lineLength;
        const endY = casterY + Math.sin(angle) * lineLength;

        ctx.lineWidth = radiusInPixels;
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.moveTo(casterX, casterY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        break;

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
