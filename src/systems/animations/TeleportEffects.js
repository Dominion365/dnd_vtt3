export const renderTeleportFlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    const phase1 = Math.max(0, 1 - progress * 2); // Shrink/Implode
    const phase2 = Math.max(0, (progress - 0.5) * 2); // Expand/Explode

    ctx.save();

    if (progress < 0.5) {
        // Implosion
        const size = gridSize * phase1;
        ctx.strokeStyle = params.color || '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI*2);
        ctx.stroke();
    } else {
        // Explosion
        const size = gridSize * phase2 * 1.5;
        const alpha = 1 - phase2;
        ctx.fillStyle = (params.secondaryColor || params.color || '#ffffff').replace('rgb','rgba').replace(')', `, ${alpha})`);
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI*2);
        ctx.fill();
    }

    ctx.restore();
};
