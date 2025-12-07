export const renderSpellCone = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = params.length * gridSize;
    const opacity = 1 - progress;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.angle);

    ctx.fillStyle = (params.color || '#ff0000').replace('rgb', 'rgba').replace(')', `, ${opacity * 0.5})`);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, -Math.PI/4, Math.PI/4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
};

export const renderGlitterBurst = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 2) * gridSize;

    // Explosion of colored particles
    const particleCount = 30;

    ctx.save();

    for (let i = 0; i < particleCount; i++) {
        // Deterministic random for each particle
        const seed = i * 137;
        const angle = (seed % 360) * (Math.PI / 180);
        const speed = ((seed % 100) / 100) * radius;

        const px = x + Math.cos(angle) * speed * progress;
        const py = y + Math.sin(angle) * speed * progress;

        const alpha = 1 - progress; // Fade out

        ctx.globalAlpha = alpha;
        ctx.fillStyle = `hsl(${seed % 360}, 100%, 70%)`; // Rainbow colors

        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderShockwave = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = gridSize * 1.5;
    const currentRadius = maxRadius * progress;
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Outer ring
    ctx.strokeStyle = params.color || '#ffffff';
    ctx.lineWidth = 4 * opacity;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner distortion (simulated with lighter ring)
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.5;
    ctx.lineWidth = 8 * opacity;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius * 0.8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};

export const renderRadiantNova = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = params.radius * gridSize;
    const currentRadius = maxRadius * progress;
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Expanding light sphere
    const grad = ctx.createRadialGradient(x, y, 0, x, y, currentRadius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, params.color || '#ffd700');
    grad.addColorStop(1, 'rgba(255, 215, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius, 0, Math.PI*2);
    ctx.fill();

    // Rays shooting out
    const rayCount = 16;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * Math.PI * 2;
        const rayStart = currentRadius * 0.8;
        const rayEnd = currentRadius * 1.2;

        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * rayStart, y + Math.sin(angle) * rayStart);
        ctx.lineTo(x + Math.cos(angle) * rayEnd, y + Math.sin(angle) * rayEnd);
        ctx.stroke();
    }

    ctx.restore();
};

export const renderSunburst = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radiusPixels = params.radius * gridSize;

    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Center glow
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radiusPixels);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, params.color || '#ffd700');
    grad.addColorStop(1, 'rgba(255, 215, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radiusPixels, 0, Math.PI*2);
    ctx.fill();

    // Rays
    const rays = 12;
    ctx.strokeStyle = params.secondaryColor || '#ffffaa';
    ctx.lineWidth = 4;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(progress * 0.5); // Slow spin

    for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const len = radiusPixels * (0.8 + Math.sin(progress * 10 + i) * 0.2);
        ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
        ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
};
