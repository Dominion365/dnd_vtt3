export const renderFloatingText = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;

    // Float upward and fade out
    const riseOffset = params.riseDistance * gridSize * Math.min(1, progress / 0.8);
    const opacity = progress < 0.55 ? 1 : Math.max(0, 1 - (progress - 0.55) / 0.45);

    ctx.save();
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Draw text with outline for better visibility
    ctx.strokeStyle = `rgba(0, 0, 0, ${opacity})`;
    ctx.lineWidth = 4;
    ctx.strokeText(params.text, x, y - riseOffset);

    // Parse hex color to rgba
    let fillColor;
    if (params.color.startsWith('#')) {
      const r = parseInt(params.color.slice(1, 3), 16);
      const g = parseInt(params.color.slice(3, 5), 16);
      const b = parseInt(params.color.slice(5, 7), 16);
      fillColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
    } else {
      fillColor = params.color.replace('rgb', 'rgba').replace(')', `, ${opacity})`);
    }
    ctx.fillStyle = fillColor;
    ctx.fillText(params.text, x, y - riseOffset);

    ctx.restore();
};

export const renderSleepZzz = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    // Spawn 3 'Z's with staggered timing
    for (let i=0; i<3; i++) {
        const localProgress = (progress * 3) - i;
        if (localProgress >= 0 && localProgress <= 1) {
            const rise = localProgress * gridSize * 1.5;
            const drift = Math.sin(localProgress * Math.PI * 2) * 10;
            const opacity = 1 - localProgress;

            ctx.save();
            ctx.font = 'bold 20px Comic Sans MS, Arial';
            ctx.fillStyle = `rgba(200, 200, 255, ${opacity})`;
            ctx.fillText("Z", x + drift + (i*5), y - rise - (i*10));
            ctx.restore();
        }
    }
};
