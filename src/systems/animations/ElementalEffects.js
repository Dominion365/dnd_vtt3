export const renderLightningStorm = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radiusPixels = params.radius * gridSize;
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Random bolts appearing in area
    // Use progress to determine which bolts are active
    // Or just re-roll randoms but seed them?
    // Let's draw 3-4 bolts that flicker

    const boltCount = 3;
    for (let i = 0; i < boltCount; i++) {
        // Shift timing for each bolt
        const boltTime = (progress * 5 + i) % 1;
        if (boltTime < 0.2) { // Bolt active for short burst
            const seed = i * 111 + Math.floor(progress * 10); // Change pos occasionally

            // Random start point in sky (above target area)
            const sx = x + (Math.sin(seed) * radiusPixels);
            const sy = y - radiusPixels - gridSize;

            // Random end point in area
            const ex = x + (Math.cos(seed * 2) * radiusPixels * 0.8);
            const ey = y + (Math.sin(seed * 2) * radiusPixels * 0.5); // Flattened oval area

            // Draw zigzag
            ctx.beginPath();
            ctx.moveTo(sx, sy);

            const segments = 8;
            let cx = sx;
            let cy = sy;

            for (let j = 1; j < segments; j++) {
                const t = j / segments;
                const tx = sx + (ex - sx) * t;
                const ty = sy + (ey - sy) * t;

                const jagged = (Math.random() - 0.5) * 20;
                cx = tx + jagged;
                cy = ty;

                ctx.lineTo(cx, cy);
            }
            ctx.lineTo(ex, ey);

            ctx.strokeStyle = params.color || '#ffffff';
            ctx.lineWidth = 3;
            ctx.shadowColor = params.secondaryColor || '#00ffff';
            ctx.shadowBlur = 10;
            ctx.stroke();

            // Flash circle at impact
            ctx.beginPath();
            ctx.arc(ex, ey, 10, 0, Math.PI*2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
        }
    }

    ctx.restore();
};

export const renderSonicRipple = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = (params.radius || 1.5) * gridSize;

    const rippleCount = 3;

    ctx.save();
    ctx.globalAlpha = 1 - progress;

    for (let i = 0; i < rippleCount; i++) {
        const rippleProgress = (progress * 3 + i) % 1; // Loops
        const currentRadius = maxRadius * rippleProgress;

        if (progress > 0.8 && rippleProgress < 0.2) continue; // Stop new ripples at end

        ctx.beginPath();
        ctx.arc(x, y, currentRadius, 0, Math.PI * 2);

        // Distortion effect via layered strokes
        ctx.strokeStyle = params.color || '#d3d3d3';
        ctx.lineWidth = 4 * (1 - rippleProgress);
        ctx.stroke();

        ctx.strokeStyle = params.secondaryColor || '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    ctx.restore();
};

export const renderIceShard = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const currentX = startX + (endX - startX) * progress;
    const currentY = startY + (endY - startY) * progress;

    ctx.save();

    if (progress < 0.9) {
        // Flying Shard
        ctx.translate(currentX, currentY);
        const angle = Math.atan2(endY - startY, endX - startX);
        ctx.rotate(angle);

        ctx.fillStyle = params.color || '#e0ffff'; // Light Cyan
        ctx.shadowColor = '#00bfff';
        ctx.shadowBlur = 5;

        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-10, 5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, -5);
        ctx.closePath();
        ctx.fill();

        // Trail
        ctx.strokeStyle = 'rgba(224, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-30, 0);
        ctx.stroke();
    } else {
        // Shatter Impact
        const impactProgress = (progress - 0.9) / 0.1;
        ctx.translate(endX, endY);

        const pieces = 6;
        ctx.fillStyle = params.color || '#e0ffff';
        ctx.globalAlpha = 1 - impactProgress;

        for (let i = 0; i < pieces; i++) {
            const angle = (i / pieces) * Math.PI * 2;
            const dist = 20 * impactProgress;

            ctx.save();
            ctx.translate(Math.cos(angle) * dist, Math.sin(angle) * dist);
            ctx.rotate(angle + impactProgress * 2);
            ctx.fillRect(-3, -3, 6, 6);
            ctx.restore();
        }
    }

    ctx.restore();
};

export const renderArcaneOrb = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const currentX = startX + (endX - startX) * progress;
    const currentY = startY + (endY - startY) * progress;

    ctx.save();

    // Orb
    const grad = ctx.createRadialGradient(currentX, currentY, 0, currentX, currentY, 10);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, params.color || '#ff00ff'); // Magenta default
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(currentX, currentY, 10, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting particles
    const orbitSpeed = progress * 20;
    for(let i=0; i<3; i++) {
        const angle = orbitSpeed + (i * (Math.PI * 2 / 3));
        const dist = 12;
        const ox = currentX + Math.cos(angle) * dist;
        const oy = currentY + Math.sin(angle) * dist;

        ctx.fillStyle = params.secondaryColor || '#00ffff';
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI*2);
        ctx.fill();
    }

    // Trail
    if (progress > 0.05) {
         // Simple previous pos calculation
         const prevX = startX + (endX - startX) * (progress - 0.05);
         const prevY = startY + (endY - startY) * (progress - 0.05);

         ctx.strokeStyle = `rgba(255, 255, 255, 0.3)`;
         ctx.lineWidth = 8;
         ctx.beginPath();
         ctx.moveTo(prevX, prevY);
         ctx.lineTo(currentX, currentY);
         ctx.stroke();
    }

    ctx.restore();
};

export const renderMeteorFall = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    // Meteor falls from top right to bottom left
    const startX = x + gridSize * 3;
    const startY = y - gridSize * 5;

    const currentX = startX + (x - startX) * progress;
    const currentY = startY + (y - startY) * progress;

    ctx.save();

    if (progress < 1) {
        // Trail
        const trailLen = 50;
        const angle = Math.atan2(y - startY, x - startX);

        const grad = ctx.createLinearGradient(currentX, currentY, currentX - Math.cos(angle)*trailLen, currentY - Math.sin(angle)*trailLen);
        grad.addColorStop(0, params.color || '#ff4500');
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.lineWidth = 20;
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(currentX, currentY);
        ctx.lineTo(currentX - Math.cos(angle)*trailLen, currentY - Math.sin(angle)*trailLen);
        ctx.stroke();

        // Head
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(currentX, currentY, 15, 0, Math.PI*2);
        ctx.fill();
    }

    // Impact explosion at end
    if (progress > 0.8) {
        const impactProgress = (progress - 0.8) / 0.2;
        ctx.globalAlpha = 1 - impactProgress;
        ctx.fillStyle = params.color || '#ff4500';
        ctx.beginPath();
        ctx.arc(x, y, gridSize * 2 * impactProgress, 0, Math.PI*2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderDarknessCloud = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = gridSize * 1.2;
    const radius = maxRadius * (progress < 0.2 ? progress / 0.2 : 1);

    const opacity = progress > 0.7 ? (1 - progress) / 0.3 : 1;

    ctx.save();

    // Dark smoky puffs
    const puffs = 5;
    for (let i = 0; i < puffs; i++) {
        const angle = (i / puffs) * Math.PI * 2 + progress;
        const dist = radius * 0.5;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        const puffSize = radius * 0.6;

        const grad = ctx.createRadialGradient(px, py, 0, px, py, puffSize);
        grad.addColorStop(0, `rgba(50, 0, 50, ${opacity * 0.8})`); // Dark purple center
        grad.addColorStop(1, `rgba(0, 0, 0, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, puffSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // Core darkness
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
    grad.addColorStop(1, `rgba(20, 0, 20, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderBoneSpirit = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const currentX = startX + (endX - startX) * progress;
    const currentY = startY + (endY - startY) * progress;

    ctx.save();
    ctx.globalAlpha = 1 - progress * 0.2; // Fade slightly at end

    // Skull Shape (Simplified)
    ctx.translate(currentX, currentY);
    const angle = Math.atan2(endY - startY, endX - startX);
    ctx.rotate(angle);

    // Green ghostly trail
    ctx.fillStyle = params.color || '#00ff00';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-20, -10);
    ctx.lineTo(-30, 0);
    ctx.lineTo(-20, 10);
    ctx.fill();

    // Head
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI*2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(3, -3, 2, 0, Math.PI*2);
    ctx.arc(3, 3, 2, 0, Math.PI*2);
    ctx.fill();

    ctx.restore();
};
