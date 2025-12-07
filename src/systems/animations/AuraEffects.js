export const renderAuraSpin = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.8;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(progress * Math.PI * 4); // Spin 2 times

    const particles = 6;
    for (let i=0; i<particles; i++) {
        const angle = (i / particles) * Math.PI * 2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;

        ctx.fillStyle = params.color;
        ctx.globalAlpha = 1 - Math.abs(0.5 - progress) * 2; // Fade in/out loop

        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
};

export const renderSpiritGuardians = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.5;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = params.color || '#aaddff';

    // Rotating spirits
    const spirits = 6;
    const rotation = progress * Math.PI * 2;

    for (let i = 0; i < spirits; i++) {
        const angle = (i / spirits) * Math.PI * 2 + rotation;
        const dist = radius + Math.sin(progress * 10 + i) * (gridSize * 0.2);

        const sx = x + Math.cos(angle) * dist;
        const sy = y + Math.sin(angle) * dist;

        // Simple spirit shape (circle with tail)
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();

        // Tail
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(
            x + Math.cos(angle - 0.5) * (dist * 0.8),
            y + Math.sin(angle - 0.5) * (dist * 0.8),
            x + Math.cos(angle - 1) * (dist * 0.5),
            y + Math.sin(angle - 1) * (dist * 0.5)
        );
        ctx.strokeStyle = params.secondaryColor || params.color || '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.restore();
};
