export const renderInsectSwarm = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = params.radius * gridSize;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    const swarmCount = 20;
    ctx.fillStyle = params.color || '#3d2b1f'; // Dark brown

    for (let i = 0; i < swarmCount; i++) {
        // Chaotic movement
        const t = progress * 10 + i;
        const r = (Math.sin(t * 0.5) * 0.5 + 0.5) * radius;
        const angle = t * 2 + Math.sin(t) * 2;

        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;

        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI*2);
        ctx.fill();

        // Wings? (Tiny flicker)
        if (Math.sin(t * 20) > 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.beginPath();
            ctx.arc(px + 2, py, 1, 0, Math.PI*2);
            ctx.fill();
            ctx.fillStyle = params.color || '#3d2b1f';
        }
    }

    ctx.restore();
};

export const renderThornWhip = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    // Whip lashes out and pulls back? Or just lashes.
    // Let's do a lash out.

    ctx.save();

    const dx = endX - startX;
    const dy = endY - startY;
    const dist = Math.sqrt(dx*dx + dy*dy);
    const angle = Math.atan2(dy, dx);

    // Control points for bezier
    const cp1x = startX + dx * 0.3 + Math.sin(progress * 10) * 20;
    const cp1y = startY + dy * 0.3 + Math.cos(progress * 10) * 20;
    const cp2x = startX + dx * 0.7 + Math.sin(progress * 10 + 2) * 20;
    const cp2y = startY + dy * 0.7 + Math.cos(progress * 10 + 2) * 20;

    // Draw vine
    ctx.beginPath();
    ctx.moveTo(startX, startY);

    // Animate the length
    // Actually whip usually snaps. Let's make it extend fully then fade.

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);

    ctx.lineWidth = 4;
    ctx.strokeStyle = params.color || '#2e8b57'; // SeaGreen
    ctx.lineCap = 'round';
    ctx.stroke();

    // Thorns
    const segments = 10;
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        // Approximate position on curve (linear interpolation for simplicity)
        const tx = startX + dx * t;
        const ty = startY + dy * t;

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + Math.cos(angle + 1.5) * 5, ty + Math.sin(angle + 1.5) * 5);
        ctx.strokeStyle = '#006400';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.restore();
};

export const renderFaerieFire = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = params.radius * gridSize;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Outline/Area
    ctx.strokeStyle = params.color || '#ff00ff'; // Magenta default
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.rect(x - radius, y - radius, radius * 2, radius * 2); // Cube usually
    ctx.stroke();

    // Glitter particles
    const particleCount = 20;
    for (let i = 0; i < particleCount; i++) {
        const px = x - radius + Math.random() * radius * 2;
        const py = y - radius + Math.random() * radius * 2;

        // Twinkle
        const size = Math.random() * 3 * Math.sin(progress * 10 + i);

        ctx.fillStyle = params.secondaryColor || '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, Math.abs(size), 0, Math.PI*2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderVineGrowth = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.2;
    const opacity = progress > 0.8 ? (1 - progress) / 0.2 : 1;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = params.color || '#228b22';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    const vines = 8;
    for (let i = 0; i < vines; i++) {
        const angle = (i / vines) * Math.PI * 2;
        const growLen = Math.min(1, progress * 1.5) * radius;

        ctx.beginPath();
        ctx.moveTo(x, y);

        // Wiggle the vine
        const segments = 5;
        for (let j = 1; j <= segments; j++) {
            const t = j / segments;
            const curLen = growLen * t;
            const wiggle = Math.sin(t * 10 + progress * 5 + i) * 10;

            const vx = x + Math.cos(angle) * curLen + Math.cos(angle + Math.PI/2) * wiggle;
            const vy = y + Math.sin(angle) * curLen + Math.sin(angle + Math.PI/2) * wiggle;

            ctx.lineTo(vx, vy);
        }

        ctx.stroke();

        // Leaves?
        if (progress > 0.3) {
             const tipX = x + Math.cos(angle) * growLen;
             const tipY = y + Math.sin(angle) * growLen;
             ctx.fillStyle = params.secondaryColor || '#32cd32';
             ctx.beginPath();
             ctx.ellipse(tipX, tipY, 3, 6, angle, 0, Math.PI*2);
             ctx.fill();
        }
    }

    ctx.restore();
};

export const renderWebTrap = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.2;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = params.color || '#dddddd';
    ctx.lineWidth = 1;

    // Radial lines
    const spokes = 8;
    for (let i = 0; i < spokes; i++) {
        const angle = (i / spokes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        ctx.stroke();
    }

    // Spiral/Concentric connections
    const rings = 5;
    for (let i = 1; i <= rings; i++) {
        const r = (i / rings) * radius;
        ctx.beginPath();
        for (let j = 0; j <= spokes; j++) {
            const angle = (j / spokes) * Math.PI * 2;
            const px = x + Math.cos(angle) * r;
            const py = y + Math.sin(angle) * r;
            if (j === 0) ctx.moveTo(px, py);
            else {
                // slight curve inwards (catenary)
                const prevAngle = ((j-1) / spokes) * Math.PI * 2;
                const prevPx = x + Math.cos(prevAngle) * r;
                const prevPy = y + Math.sin(prevAngle) * r;

                // control point closer to center
                const midAngle = (angle + prevAngle) / 2;
                const midR = r * 0.8;
                const cx = x + Math.cos(midAngle) * midR;
                const cy = y + Math.sin(midAngle) * midR;

                ctx.quadraticCurveTo(cx, cy, px, py);
            }
        }
        ctx.stroke();
    }

    ctx.restore();
};
