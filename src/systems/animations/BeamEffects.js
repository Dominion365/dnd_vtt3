export const renderLaserBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const fromX = params.fromX * gridSize + offsetX;
    const fromY = params.fromY * gridSize + offsetY;
    const toX = params.toX * gridSize + offsetX;
    const toY = params.toY * gridSize + offsetY;
    const opacity = progress < 0.2 ? progress / 0.2 : 1 - ((progress - 0.2) / 0.8);

    const color = params.color || '#00ffff';
    const coreColor = params.coreColor || '#ffffff';

    ctx.save();

    ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', `, ${opacity * 0.3})`);
    ctx.lineWidth = (params.width || 3) * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', `, ${opacity})`);
    ctx.lineWidth = params.width || 3;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.strokeStyle = coreColor.replace('rgb', 'rgba').replace(')', `, ${opacity})`);
    ctx.lineWidth = (params.width || 3) * 0.5;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.restore();
};

export const renderDrainBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    // Particles flowing from source to target (reversed for drain logic if needed)
    // Params passed are: from target TO caster

    const particles = 10;
    ctx.save();
    ctx.fillStyle = params.color;

    for(let i=0; i<particles; i++) {
        const pOffset = (progress + (i/particles)) % 1;
        const curX = startX + (endX - startX) * pOffset;
        const curY = startY + (endY - startY) * pOffset;

        // Add some spiral
        const orthoAngle = Math.atan2(endY - startY, endX - startX) + Math.PI/2;
        const spiralAmp = Math.sin(pOffset * Math.PI * 4) * 10;

        const sx = curX + Math.cos(orthoAngle) * spiralAmp;
        const sy = curY + Math.sin(orthoAngle) * spiralAmp;

        ctx.beginPath();
        ctx.arc(sx, sy, 3 * (1-Math.abs(0.5-pOffset)), 0, Math.PI*2);
        ctx.fill();
    }
    ctx.restore();
};

export const renderChaosBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const opacity = 1 - progress;

    ctx.save();

    // Zig zag lightning style
    const segments = 10;
    const dx = endX - startX;
    const dy = endY - startY;

    ctx.beginPath();
    ctx.moveTo(startX, startY);

    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const cx = startX + dx * t;
        const cy = startY + dy * t;

        // Random offset based on time to make it crackle
        const offsetAmount = 20 * opacity;
        const offsetX = (Math.random() - 0.5) * offsetAmount;
        const offsetY = (Math.random() - 0.5) * offsetAmount;

        ctx.lineTo(cx + offsetX, cy + offsetY);
    }

    ctx.lineTo(endX, endY);

    // Colors cycle through spectrum
    const hue = (progress * 360 * 2) % 360;
    ctx.strokeStyle = `hsla(${hue}, 100%, 50%, ${opacity})`;
    ctx.lineWidth = 4;
    ctx.shadowBlur = 10;
    ctx.shadowColor = `hsla(${hue}, 100%, 70%, ${opacity})`;
    ctx.stroke();

    // Core white line
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
};
