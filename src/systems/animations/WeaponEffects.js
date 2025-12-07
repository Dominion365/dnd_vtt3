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

    const x = params.fromX + (params.toX - params.fromX) * progress;
    const y = params.fromY + (params.toY - params.fromY) * progress;

    const canvasX = x * gridSize + offsetX;
    const canvasY = y * gridSize + offsetY;

    ctx.save();
    ctx.strokeStyle = params.color || '#ffff00';
    ctx.lineWidth = params.width || 2;
    ctx.globalAlpha = 1 - progress * 0.5;

    // Trail
    const trailLength = 0.1; // percent of distance
    const trailX = (x - (params.toX - params.fromX) * trailLength) * gridSize + offsetX;
    const trailY = (y - (params.toY - params.fromY) * trailLength) * gridSize + offsetY;

    // Use trailColor if available
    if (params.trailColor) {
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
