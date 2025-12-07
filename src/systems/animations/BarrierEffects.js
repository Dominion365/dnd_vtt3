export const renderWallRise = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x1 = params.fromX * gridSize + offsetX;
    const y1 = params.fromY * gridSize + offsetY;
    const x2 = params.toX * gridSize + offsetX;
    const y2 = params.toY * gridSize + offsetY;

    // Draw flame particles along the line
    const distance = Math.sqrt(Math.pow(x2-x1, 2) + Math.pow(y2-y1, 2));
    const steps = Math.ceil(distance / 20);

    const rise = Math.sin(progress * Math.PI) * 20; // Height of flames
    const opacity = progress < 0.2 ? progress/0.2 : (progress > 0.8 ? (1-progress)/0.2 : 1);

    ctx.save();
    for (let i=0; i<=steps; i++) {
        const px = x1 + (x2-x1) * (i/steps);
        const py = y1 + (y2-y1) * (i/steps);

        // Random flicker
        const flicker = Math.random() * 5;

        ctx.beginPath();
        ctx.moveTo(px - 5, py);
        ctx.quadraticCurveTo(px, py - rise - flicker, px + 5, py);
        ctx.fillStyle = (params.color || '#ff4500').replace('rgb', 'rgba').replace(')', `, ${opacity})`);
        ctx.fill();
    }
    ctx.restore();
};

export const renderBladeBarrier = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.2;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    const blades = 6;
    const rotation = progress * Math.PI * 4; // Fast spin

    for (let i = 0; i < blades; i++) {
        const angle = (i / blades) * Math.PI * 2 + rotation;
        const bx = x + Math.cos(angle) * radius;
        const by = y + Math.sin(angle) * radius;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(angle + Math.PI/2); // Point tangent to circle

        // Draw Blade
        ctx.fillStyle = params.color || '#c0c0c0';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(5, 10);
        ctx.lineTo(0, 8);
        ctx.lineTo(-5, 10);
        ctx.fill();

        // Shine
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 8);
        ctx.stroke();

        ctx.restore();
    }

    ctx.restore();
};
