import { drawGlowParticle, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

export const renderInsectSwarm = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = params.radius * gridSize;
    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));

    ctx.save();
    ctx.globalAlpha = opacity;

    const swarmCount = 86;
    ctx.fillStyle = params.color || '#3d2b1f'; // Dark brown

    for (let i = 0; i < swarmCount; i++) {
        const seed = i * 9.7 + 1.2;
        const orbit = loopPhase(progress, 1 + (i % 3)) + seededRandom(seed) * Math.PI * 2;
        const flutter = loopPhase(progress, 6 + (i % 4)) + seededRandom(seed + 2.8) * Math.PI * 2;
        const r = (0.18 + seededRandom(seed + 4.8) * 0.82) * radius * (0.72 + Math.sin(flutter) * 0.22);
        const angle = orbit + Math.sin(loopPhase(progress, 2) + i) * 1.3;

        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;

        ctx.beginPath();
        ctx.arc(px, py, 1.4 + seededRandom(seed + 13.5) * 1.5, 0, Math.PI*2);
        ctx.fill();

        // Wings? (Tiny flicker)
        if (Math.sin(flutter) > 0) {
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

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
        const t = i / 20;
        const bx = startX + dx * t;
        const by = startY + dy * t;
        const pulse = Math.sin(progress * Math.PI + i) * 0.5 + 0.5;

        drawGlowParticle(ctx, bx, by, gridSize * 0.045 * pulse, params.secondaryColor || '#6ee86e', (1 - progress * 0.4) * pulse * 0.45, '#ffffff');
    }

    ctx.restore();
};

export const renderFaerieFire = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const width = (params.width || (params.radius || 2) * 2) * gridSize;
    const height = (params.height || (params.radius || 2) * 2) * gridSize;
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));

    ctx.save();
    ctx.globalAlpha = opacity;

    // Outline/Area
    ctx.strokeStyle = params.color || '#ff00ff'; // Magenta default
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.rect(x - halfWidth, y - halfHeight, width, height);
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';

    // Glitter particles
    const particleCount = 70;
    for (let i = 0; i < particleCount; i++) {
        const life = loopLife(progress, seededRandom(i + 30.4), 2);
        const px = x - halfWidth + seededRandom(i + 36.9) * width;
        const py = y - halfHeight + loopLife(progress, seededRandom(i + 42.2), 1) * height;

        // Twinkle
        const twinkle = Math.sin(life * Math.PI);
        const size = gridSize * (0.025 + seededRandom(i + 48.6) * 0.055) * (0.3 + twinkle * 0.7);

        drawGlowParticle(ctx, px, py, Math.abs(size) * 2.8, i % 4 === 0 ? params.color || '#ff00ff' : params.secondaryColor || '#ffffff', opacity * (0.2 + twinkle * 0.6), '#ffffff');
    }

    ctx.restore();
};

export const renderVineGrowth = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const width = params.width ? params.width * gridSize : null;
    const height = params.height ? params.height * gridSize : null;
    const radius = (params.radius || Math.max(params.width || 0, params.height || 0) / 2 || 1.2) * gridSize;
    const opacity = params.persistent ? 1 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = params.color || '#228b22';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    if (width && height) {
        ctx.fillStyle = params.color || '#228b22';
        ctx.globalAlpha = opacity * 0.12;
        ctx.fillRect(x - width / 2, y - height / 2, width, height);
        ctx.globalAlpha = opacity;
    }

    const vines = 8;
    for (let i = 0; i < vines; i++) {
        const angle = (i / vines) * Math.PI * 2;
        const growth = params.persistent ? 1 : Math.min(1, progress * 1.5);
        const growLen = growth * radius;
        const targetX = width
            ? x - width / 2 + seededRandom(i + 160.3) * width
            : x + Math.cos(angle) * growLen;
        const targetY = height
            ? y - height / 2 + seededRandom(i + 166.7) * height
            : y + Math.sin(angle) * growLen;

        ctx.beginPath();
        ctx.moveTo(x, y);

        // Wiggle the vine
        const segments = 5;
        for (let j = 1; j <= segments; j++) {
            const t = j / segments;
            const curLen = growLen * t;
            const wiggle = Math.sin(t * 10 + loopPhase(progress) + i) * 10;

            const vx = width
                ? x + (targetX - x) * t * growth + Math.cos(angle + Math.PI/2) * wiggle
                : x + Math.cos(angle) * curLen + Math.cos(angle + Math.PI/2) * wiggle;
            const vy = height
                ? y + (targetY - y) * t * growth + Math.sin(angle + Math.PI/2) * wiggle
                : y + Math.sin(angle) * curLen + Math.sin(angle + Math.PI/2) * wiggle;

            ctx.lineTo(vx, vy);
        }

        ctx.stroke();

        // Leaves?
        if (params.persistent || progress > 0.3) {
             const tipX = width ? x + (targetX - x) * growth : x + Math.cos(angle) * growLen;
             const tipY = height ? y + (targetY - y) * growth : y + Math.sin(angle) * growLen;
             ctx.fillStyle = params.secondaryColor || '#32cd32';
             ctx.beginPath();
             ctx.ellipse(tipX, tipY, 3, 6, angle, 0, Math.PI*2);
             ctx.fill();
        }

        const motes = 5;
        for (let j = 0; j < motes; j++) {
            const t = j / motes;
            const moteWave = Math.sin(t * 10 + loopPhase(progress) + i);
            const px = x + Math.cos(angle) * growLen * t + Math.cos(angle + Math.PI / 2) * moteWave * 8;
            const py = y + Math.sin(angle) * growLen * t + Math.sin(angle + Math.PI / 2) * moteWave * 8;

            const moteAlpha = params.persistent ? opacity * (0.18 + (moteWave * 0.5 + 0.5) * 0.14) : opacity * progress * 0.28;
            drawGlowParticle(ctx, px, py, gridSize * 0.035, params.secondaryColor || '#32cd32', moteAlpha, '#e9ffd2');
        }
    }

    ctx.restore();
};

export const renderWebTrap = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const width = params.width ? params.width * gridSize : null;
    const height = params.height ? params.height * gridSize : null;
    const radius = (params.radius || Math.max(params.width || 0, params.height || 0) / 2 || 1.2) * gridSize;
    const halfWidth = width ? width / 2 : radius;
    const halfHeight = height ? height / 2 : radius;
    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = params.color || '#dddddd';
    ctx.lineWidth = 1;

    if (width && height) {
        ctx.strokeRect(x - halfWidth, y - halfHeight, width, height);
    }

    // Radial lines
    const spokes = 8;
    for (let i = 0; i < spokes; i++) {
        const angle = (i / spokes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        const edgeScale = width && height
            ? Math.min(
                Math.abs(halfWidth / (Math.cos(angle) || 0.0001)),
                Math.abs(halfHeight / (Math.sin(angle) || 0.0001))
            )
            : radius;
        ctx.lineTo(x + Math.cos(angle) * edgeScale, y + Math.sin(angle) * edgeScale);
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

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 36; i++) {
        const angle = seededRandom(i + 70.5) * Math.PI * 2;
        const dist = radius * (0.18 + seededRandom(i + 76.8) * 0.82);
        const px = width ? x - halfWidth + seededRandom(i + 76.8) * width : x + Math.cos(angle) * dist;
        const py = height ? y - halfHeight + seededRandom(i + 82.2) * height : y + Math.sin(angle) * dist;
        const shimmer = Math.sin(loopPhase(progress, 2) + i) * 0.5 + 0.5;

        drawGlowParticle(ctx, px, py, gridSize * (0.018 + shimmer * 0.035), params.color || '#dddddd', opacity * shimmer * 0.42, '#ffffff');
        if (i % 6 === 0) {
            drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * 0.12 * shimmer, params.color || '#dddddd', opacity * shimmer * 0.35, 0.8);
        }
    }

    ctx.restore();
};
