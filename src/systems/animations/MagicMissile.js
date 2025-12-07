export const renderMagicMissile = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    // Simple wobble
    const wobble = Math.sin(progress * Math.PI * 4) * 20 * (1-progress);
    const dx = endX - startX;
    const dy = endY - startY;
    const angle = Math.atan2(dy, dx);
    const perpAngle = angle + Math.PI / 2;

    const currentX = startX + dx * progress + Math.cos(perpAngle) * wobble;
    const currentY = startY + dy * progress + Math.sin(perpAngle) * wobble;

    ctx.save();
    ctx.fillStyle = params.color;
    ctx.shadowColor = params.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(currentX, currentY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.beginPath();
    ctx.moveTo(currentX, currentY);
    // Calculate prev position for tail
    const prevProgress = Math.max(0, progress - 0.05);
    const prevWobble = Math.sin(prevProgress * Math.PI * 4) * 20 * (1-prevProgress);
    const prevX = startX + dx * prevProgress + Math.cos(perpAngle) * prevWobble;
    const prevY = startY + dy * prevProgress + Math.sin(perpAngle) * prevWobble;

    ctx.strokeStyle = params.trailColor || params.color;
    ctx.lineWidth = 3;
    ctx.lineTo(prevX, prevY);
    ctx.stroke();

    ctx.restore();
};
