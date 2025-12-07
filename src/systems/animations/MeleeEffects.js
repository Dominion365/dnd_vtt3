export const renderSwordSlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = params.radius * progress;
    const opacity = 1 - progress;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction);

    const gradient = ctx.createLinearGradient(-radius, 0, radius, 0);
    gradient.addColorStop(0, `rgba(200, 200, 255, 0)`);
    gradient.addColorStop(0.5, `rgba(150, 200, 255, ${opacity})`);
    gradient.addColorStop(1, `rgba(200, 200, 255, 0)`);

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();

    ctx.restore();
};
