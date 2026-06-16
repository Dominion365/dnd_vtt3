/**
 * Renders an arrow projectile flying from attacker to target
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} params - Animation parameters (fromX, fromY, toX, toY, color)
 * @param {number} progress - Animation progress (0-1)
 * @param {number} gridSize - Size of grid squares
 * @param {number} offsetX - Canvas X offset
 * @param {number} offsetY - Canvas Y offset
 */
export const renderArrowProjectile = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;
    
    // Guard against undefined/NaN coordinates
    if (params.fromX === undefined || params.fromY === undefined ||
        params.toX === undefined || params.toY === undefined ||
        !Number.isFinite(params.fromX) || !Number.isFinite(params.fromY) ||
        !Number.isFinite(params.toX) || !Number.isFinite(params.toY)) {
        console.warn('[renderArrowProjectile] Invalid coordinates, skipping render:', params);
        return;
    }

    // Ease-out for deceleration at target
    const easeProgress = 1 - Math.pow(1 - progress, 2);
    
    const x = params.fromX + (params.toX - params.fromX) * easeProgress;
    const y = params.fromY + (params.toY - params.fromY) * easeProgress;

    const canvasX = x * gridSize + offsetX + gridSize / 2;
    const canvasY = y * gridSize + offsetY + gridSize / 2;
    
    if (!Number.isFinite(canvasX) || !Number.isFinite(canvasY)) {
        return;
    }

    // Calculate angle towards target
    const angle = Math.atan2(params.toY - params.fromY, params.toX - params.fromX);
    const arrowLength = params.length || 20;
    const arrowWidth = params.width || 3;
    const color = params.color || '#8B4513'; // Brown for arrow shaft
    const headColor = params.headColor || '#C0C0C0'; // Silver for arrowhead
    const fletchingColor = params.fletchingColor || '#ff4444'; // Red fletching

    ctx.save();
    ctx.translate(canvasX, canvasY);
    ctx.rotate(angle);
    
    // Motion blur trail
    if (progress < 0.8) {
        const trailLength = arrowLength * 2;
        const trailGradient = ctx.createLinearGradient(-trailLength, 0, 0, 0);
        trailGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        trailGradient.addColorStop(1, `rgba(200, 200, 200, ${0.3 * (1 - progress)})`);
        
        ctx.strokeStyle = trailGradient;
        ctx.lineWidth = arrowWidth * 0.5;
        ctx.beginPath();
        ctx.moveTo(-trailLength, 0);
        ctx.lineTo(0, 0);
        ctx.stroke();
    }
    
    // Arrow shaft
    ctx.strokeStyle = color;
    ctx.lineWidth = arrowWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-arrowLength * 0.7, 0);
    ctx.lineTo(arrowLength * 0.3, 0);
    ctx.stroke();
    
    // Arrowhead (triangular)
    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.moveTo(arrowLength * 0.5, 0);
    ctx.lineTo(arrowLength * 0.2, -arrowWidth * 1.5);
    ctx.lineTo(arrowLength * 0.2, arrowWidth * 1.5);
    ctx.closePath();
    ctx.fill();
    
    // Fletching (feathers at back)
    ctx.fillStyle = fletchingColor;
    ctx.globalAlpha = 0.8;
    
    // Top fletching
    ctx.beginPath();
    ctx.moveTo(-arrowLength * 0.7, 0);
    ctx.lineTo(-arrowLength * 0.5, -arrowWidth * 2);
    ctx.lineTo(-arrowLength * 0.4, 0);
    ctx.closePath();
    ctx.fill();
    
    // Bottom fletching
    ctx.beginPath();
    ctx.moveTo(-arrowLength * 0.7, 0);
    ctx.lineTo(-arrowLength * 0.5, arrowWidth * 2);
    ctx.lineTo(-arrowLength * 0.4, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
};

/**
 * Renders a crossbow bolt projectile
 */
export const renderBoltProjectile = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;
    
    if (params.fromX === undefined || params.fromY === undefined ||
        params.toX === undefined || params.toY === undefined ||
        !Number.isFinite(params.fromX) || !Number.isFinite(params.fromY) ||
        !Number.isFinite(params.toX) || !Number.isFinite(params.toY)) {
        return;
    }

    const easeProgress = 1 - Math.pow(1 - progress, 2);
    
    const x = params.fromX + (params.toX - params.fromX) * easeProgress;
    const y = params.fromY + (params.toY - params.fromY) * easeProgress;

    const canvasX = x * gridSize + offsetX + gridSize / 2;
    const canvasY = y * gridSize + offsetY + gridSize / 2;
    
    if (!Number.isFinite(canvasX) || !Number.isFinite(canvasY)) return;

    const angle = Math.atan2(params.toY - params.fromY, params.toX - params.fromX);
    const boltLength = params.length || 15;
    const boltWidth = params.width || 2;

    ctx.save();
    ctx.translate(canvasX, canvasY);
    ctx.rotate(angle);
    
    // Motion blur
    if (progress < 0.8) {
        const trailGradient = ctx.createLinearGradient(-boltLength * 2, 0, 0, 0);
        trailGradient.addColorStop(0, 'rgba(150, 150, 150, 0)');
        trailGradient.addColorStop(1, `rgba(150, 150, 150, ${0.4 * (1 - progress)})`);
        
        ctx.strokeStyle = trailGradient;
        ctx.lineWidth = boltWidth * 0.5;
        ctx.beginPath();
        ctx.moveTo(-boltLength * 2, 0);
        ctx.lineTo(0, 0);
        ctx.stroke();
    }
    
    // Bolt shaft (darker, shorter than arrow)
    ctx.strokeStyle = '#4a3728';
    ctx.lineWidth = boltWidth + 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-boltLength * 0.6, 0);
    ctx.lineTo(boltLength * 0.3, 0);
    ctx.stroke();
    
    // Metal tip
    ctx.fillStyle = '#708090';
    ctx.beginPath();
    ctx.moveTo(boltLength * 0.5, 0);
    ctx.lineTo(boltLength * 0.15, -boltWidth * 1.2);
    ctx.lineTo(boltLength * 0.15, boltWidth * 1.2);
    ctx.closePath();
    ctx.fill();
    
    // Small vanes (instead of fletching)
    ctx.fillStyle = '#2a2a2a';
    ctx.beginPath();
    ctx.moveTo(-boltLength * 0.6, 0);
    ctx.lineTo(-boltLength * 0.45, -boltWidth * 1.5);
    ctx.lineTo(-boltLength * 0.35, 0);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(-boltLength * 0.6, 0);
    ctx.lineTo(-boltLength * 0.45, boltWidth * 1.5);
    ctx.lineTo(-boltLength * 0.35, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
};

export const renderMuzzleFlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = params.size * (1 - progress);
    const opacity = 1 - progress;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.angle);

    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    gradient.addColorStop(0, `rgba(255, 255, 100, ${opacity})`);
    gradient.addColorStop(0.5, `rgba(255, 150, 0, ${opacity * 0.8})`);
    gradient.addColorStop(1, `rgba(255, 0, 0, 0)`);

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderProjectile = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;
    
    // Guard against undefined/NaN coordinates
    if (params.fromX === undefined || params.fromY === undefined ||
        params.toX === undefined || params.toY === undefined ||
        !Number.isFinite(params.fromX) || !Number.isFinite(params.fromY) ||
        !Number.isFinite(params.toX) || !Number.isFinite(params.toY)) {
        console.warn('[renderProjectile] Invalid coordinates, skipping render:', params);
        return;
    }

    const x = params.fromX + (params.toX - params.fromX) * progress;
    const y = params.fromY + (params.toY - params.fromY) * progress;

    const canvasX = x * gridSize + offsetX;
    const canvasY = y * gridSize + offsetY;
    
    // Guard against NaN canvas coordinates
    if (!Number.isFinite(canvasX) || !Number.isFinite(canvasY)) {
        console.warn('[renderProjectile] Calculated NaN canvas coordinates, skipping render');
        return;
    }

    ctx.save();
    ctx.strokeStyle = params.color || '#ffff00';
    ctx.lineWidth = params.width || 2;
    ctx.globalAlpha = 1 - progress * 0.5;

    // Trail
    const trailLength = 0.1; // percent of distance
    const trailX = (x - (params.toX - params.fromX) * trailLength) * gridSize + offsetX;
    const trailY = (y - (params.toY - params.fromY) * trailLength) * gridSize + offsetY;

    // Use trailColor if available - only create gradient if coordinates are finite
    if (params.trailColor && Number.isFinite(trailX) && Number.isFinite(trailY)) {
        const grad = ctx.createLinearGradient(trailX, trailY, canvasX, canvasY);
        grad.addColorStop(0, `rgba(0,0,0,0)`);
        grad.addColorStop(1, params.color);
        ctx.strokeStyle = grad;
    }

    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(canvasX, canvasY);
    ctx.stroke();

    // Head
    ctx.fillStyle = params.color;
    ctx.beginPath();
    ctx.arc(canvasX, canvasY, params.width * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};
