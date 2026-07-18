import { colorWithAlpha, drawGlowParticle, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

export const renderWallRise = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x1 = params.fromX * gridSize + offsetX;
    const y1 = params.fromY * gridSize + offsetY;
    const x2 = params.toX * gridSize + offsetX;
    const y2 = params.toY * gridSize + offsetY;

    const distance = Math.sqrt(Math.pow(x2-x1, 2) + Math.pow(y2-y1, 2));
    const steps = Math.max(6, Math.ceil(distance / (gridSize * 0.28)));

    const rise = params.persistent ? gridSize * (0.26 + Math.sin(progress * Math.PI * 2) * 0.08) : Math.sin(progress * Math.PI) * gridSize * 0.38;
    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress/0.2 : (progress > 0.8 ? (1-progress)/0.2 : 1));
    const color = params.color || '#ff4500';
    const secondaryColor = params.secondaryColor || '#ffd166';
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const normal = angle + Math.PI / 2;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.strokeStyle = colorWithAlpha(color, opacity * 0.34);
    ctx.lineWidth = gridSize * 0.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.62);
    ctx.lineWidth = gridSize * 0.11;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    for (let i=0; i<=steps; i++) {
        const t = i / steps;
        const baseX = x1 + (x2-x1) * t;
        const baseY = y1 + (y2-y1) * t;
        const flicker = Math.sin(loopPhase(progress, 2) + seededRandom(i + 916.2) * Math.PI * 2) * gridSize * 0.09;
        const width = gridSize * (0.14 + seededRandom(i + 920.4) * 0.08);
        const height = rise * (0.75 + seededRandom(i + 927.1) * 0.8);
        const px = baseX + Math.cos(normal) * flicker;
        const py = baseY + Math.sin(normal) * flicker;
        const tipX = px + Math.cos(normal) * height;
        const tipY = py + Math.sin(normal) * height;

        ctx.beginPath();
        ctx.moveTo(px - Math.cos(angle) * width, py - Math.sin(angle) * width);
        ctx.quadraticCurveTo(
            px + Math.cos(normal) * height * 0.4 + Math.cos(angle) * flicker,
            py + Math.sin(normal) * height * 0.4 + Math.sin(angle) * flicker,
            tipX,
            tipY
        );
        ctx.quadraticCurveTo(
            px + Math.cos(normal) * height * 0.18 - Math.cos(angle) * flicker,
            py + Math.sin(normal) * height * 0.18 - Math.sin(angle) * flicker,
            px + Math.cos(angle) * width,
            py + Math.sin(angle) * width
        );
        ctx.closePath();
        ctx.fillStyle = colorWithAlpha(i % 3 === 0 ? secondaryColor : color, opacity * 0.78);
        ctx.fill();

        if (i % 2 === 0) {
            drawGlowParticle(ctx, tipX, tipY, gridSize * 0.11, secondaryColor, opacity * 0.45, '#fff7b0');
        }
    }

    for (let i = 0; i < steps * 2; i++) {
        const t = seededRandom(i + 940.6);
        const px = x1 + (x2 - x1) * t + Math.cos(normal) * (seededRandom(i + 947.2) - 0.5) * gridSize * 0.42;
        const py = y1 + (y2 - y1) * t + Math.sin(normal) * (seededRandom(i + 947.2) - 0.5) * gridSize * 0.42;
        const emberLife = loopLife(progress, seededRandom(i + 953.5), 1 + (i % 2));
        const emberX = px + Math.cos(normal) * gridSize * emberLife * 0.6;
        const emberY = py + Math.sin(normal) * gridSize * emberLife * 0.6 - gridSize * emberLife * 0.12;

        drawSpark(ctx, emberX, emberY, normal, gridSize * 0.16 * (1 - emberLife), secondaryColor, opacity * Math.sin(emberLife * Math.PI) * 0.58, 1.1);
    }

    ctx.restore();
};

export const renderBladeBarrier = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.2;
    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));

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

export const renderWallOfForce = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x1 = params.fromX * gridSize + offsetX;
    const y1 = params.fromY * gridSize + offsetY;
    const x2 = params.toX * gridSize + offsetX;
    const y2 = params.toY * gridSize + offsetY;
    const color = params.color || '#8b5cf6';
    const secondaryColor = params.secondaryColor || '#e0f2fe';
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx);
    const normal = angle + Math.PI / 2;
    const reveal = params.persistent ? 1 : Math.min(1, progress / 0.24);
    const opacity = params.persistent
        ? 0.82
        : (progress > 0.82 ? Math.max(0, (1 - progress) / 0.18) : 1);
    const shimmer = 0.75 + Math.sin(progress * Math.PI * 4) * 0.16;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    const endX = x1 + dx * reveal;
    const endY = y1 + dy * reveal;

    ctx.strokeStyle = colorWithAlpha(color, opacity * 0.13);
    ctx.lineWidth = gridSize * 0.62;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.34 * shimmer);
    ctx.lineWidth = gridSize * 0.055;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(color, opacity * 0.24);
    ctx.lineWidth = gridSize * 0.018;
    for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(x1 + Math.cos(normal) * gridSize * 0.22 * side, y1 + Math.sin(normal) * gridSize * 0.22 * side);
        ctx.lineTo(endX + Math.cos(normal) * gridSize * 0.22 * side, endY + Math.sin(normal) * gridSize * 0.22 * side);
        ctx.stroke();
    }

    const cells = Math.max(4, Math.ceil(distance / gridSize));
    for (let i = 0; i <= cells * 2; i++) {
        const t = (i / (cells * 2)) * reveal;
        const baseX = x1 + dx * t;
        const baseY = y1 + dy * t;
        const cross = ((i % 2) - 0.5) * gridSize * 0.38;
        const px = baseX + Math.cos(normal) * cross;
        const py = baseY + Math.sin(normal) * cross;
        const localAlpha = opacity * (0.16 + Math.sin(loopPhase(progress) + i) * 0.08);

        ctx.strokeStyle = colorWithAlpha(i % 3 === 0 ? secondaryColor : color, localAlpha);
        ctx.lineWidth = gridSize * 0.014;
        ctx.beginPath();
        for (let side = 0; side < 6; side++) {
            const theta = angle + Math.PI / 6 + side * Math.PI / 3;
            const hx = px + Math.cos(theta) * gridSize * 0.13;
            const hy = py + Math.sin(theta) * gridSize * 0.13;
            if (side === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
    }

    for (let i = 0; i < Math.min(70, cells * 9); i++) {
        const seed = i * 8.2 + 1860.7;
        const t = loopLife(progress, seededRandom(seed), 1 + (i % 2)) * reveal;
        const side = (seededRandom(seed + 2.5) - 0.5) * gridSize * 0.62;
        const px = x1 + dx * t + Math.cos(normal) * side;
        const py = y1 + dy * t + Math.sin(normal) * side;
        const moteAlpha = opacity * (0.15 + seededRandom(seed + 4.6) * 0.28) * (0.7 + Math.sin(loopPhase(progress, 2) + i) * 0.3);
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(seed + 5.8) * 0.036), i % 5 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    for (let i = 0; i < cells; i++) {
        const t = (i + 0.5) / cells * reveal;
        const px = x1 + dx * t;
        const py = y1 + dy * t;
        drawSpark(ctx, px, py, normal, gridSize * 0.3, secondaryColor, opacity * 0.24, gridSize * 0.015);
    }

    ctx.restore();
};

export const renderForcecage = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const width = (params.width || 4) * gridSize;
    const height = (params.height || params.width || 4) * gridSize;
    const color = params.color || '#8b5cf6';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const reveal = params.persistent && params.showCasting
        ? Math.min(1, progress / 0.42)
        : (params.persistent ? 1 : Math.min(1, progress / 0.5));
    const opacity = params.persistent ? 0.84 : (progress > 0.84 ? Math.max(0, (1 - progress) / 0.16) : 1);
    const left = x - width / 2;
    const top = y - height / 2;
    const right = x + width / 2;
    const bottom = y + height / 2;
    const shimmer = 0.75 + Math.sin(progress * Math.PI * 6) * 0.18;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    const corners = [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom }
    ];

    corners.forEach((corner, index) => {
        const anchorReveal = Math.max(0, Math.min(1, (reveal - index * 0.05) / 0.25));
        if (anchorReveal <= 0) return;
        const sparkAlpha = opacity * Math.sin(anchorReveal * Math.PI) * 0.72;
        drawGlowParticle(ctx, corner.x, corner.y, gridSize * (0.12 + anchorReveal * 0.1), secondaryColor, sparkAlpha, secondaryColor);
        drawSpark(ctx, corner.x, corner.y, index * Math.PI / 2, gridSize * (0.28 + anchorReveal * 0.24), secondaryColor, sparkAlpha * 0.8, gridSize * 0.016);
    });

    ctx.fillStyle = colorWithAlpha(color, opacity * 0.045 * reveal);
    ctx.fillRect(left, top, width, height);

    const edge = (sx, sy, ex, ey, t0, t1) => {
        const local = Math.max(0, Math.min(1, (reveal - t0) / (t1 - t0)));
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (ex - sx) * local, sy + (ey - sy) * local);
        ctx.stroke();
    };

    ctx.strokeStyle = colorWithAlpha(color, opacity * 0.28);
    ctx.lineWidth = gridSize * 0.18;
    edge(left, top, right, top, 0, 0.25);
    edge(right, top, right, bottom, 0.18, 0.45);
    edge(right, bottom, left, bottom, 0.36, 0.7);
    edge(left, bottom, left, top, 0.58, 1);

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.48 * shimmer);
    ctx.lineWidth = gridSize * 0.035;
    edge(left, top, right, top, 0, 0.25);
    edge(right, top, right, bottom, 0.18, 0.45);
    edge(right, bottom, left, bottom, 0.36, 0.7);
    edge(left, bottom, left, top, 0.58, 1);

    const barsX = Math.max(2, Math.round(width / gridSize));
    const barsY = Math.max(2, Math.round(height / gridSize));

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.22);
    ctx.lineWidth = gridSize * 0.018;
    for (let i = 1; i < barsX; i++) {
        const t = i / barsX;
        const local = Math.max(0, Math.min(1, (reveal - 0.28 - i * 0.035) / 0.32));
        if (local <= 0) continue;
        const px = left + width * t;
        const topEnd = top + (height / 2) * local;
        const bottomEnd = bottom - (height / 2) * local;
        ctx.beginPath();
        ctx.moveTo(px, top);
        ctx.lineTo(px, topEnd);
        ctx.moveTo(px, bottom);
        ctx.lineTo(px, bottomEnd);
        ctx.stroke();

        drawGlowParticle(ctx, px, topEnd, gridSize * 0.035, secondaryColor, opacity * local * 0.28, secondaryColor);
        drawGlowParticle(ctx, px, bottomEnd, gridSize * 0.035, secondaryColor, opacity * local * 0.28, secondaryColor);
    }
    for (let i = 1; i < barsY; i++) {
        const t = i / barsY;
        const local = Math.max(0, Math.min(1, (reveal - 0.38 - i * 0.035) / 0.3));
        if (local <= 0) continue;
        const py = top + height * t;
        const leftEnd = left + (width / 2) * local;
        const rightEnd = right - (width / 2) * local;
        ctx.beginPath();
        ctx.moveTo(left, py);
        ctx.lineTo(leftEnd, py);
        ctx.moveTo(right, py);
        ctx.lineTo(rightEnd, py);
        ctx.stroke();

        drawGlowParticle(ctx, leftEnd, py, gridSize * 0.035, secondaryColor, opacity * local * 0.28, secondaryColor);
        drawGlowParticle(ctx, rightEnd, py, gridSize * 0.035, secondaryColor, opacity * local * 0.28, secondaryColor);
    }

    for (let i = 0; i < 72; i++) {
        const seed = i * 7.9 + 2260.2;
        const side = i % 4;
        const t = loopLife(progress, seededRandom(seed), 1 + (i % 2));
        let px;
        let py;
        if (side === 0) {
            px = left + width * t;
            py = top;
        } else if (side === 1) {
            px = right;
            py = top + height * t;
        } else if (side === 2) {
            px = right - width * t;
            py = bottom;
        } else {
            px = left;
            py = bottom - height * t;
        }
        const alpha = opacity * reveal * (0.18 + seededRandom(seed + 3.4) * 0.32);
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(seed + 4.8) * 0.04), i % 5 === 0 ? secondaryColor : color, alpha, secondaryColor);
    }

    for (let i = 0; i < 4; i++) {
        const cx = i < 2 ? left : right;
        const cy = i === 0 || i === 3 ? top : bottom;
        drawSpark(ctx, cx, cy, i * Math.PI / 2, gridSize * 0.34, secondaryColor, opacity * reveal * 0.36, gridSize * 0.014);
    }

    ctx.restore();
};

export const renderResilientSphere = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 1) * gridSize;
    const color = params.color || '#60a5fa';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const reveal = params.persistent && !params.showCasting ? 1 : Math.min(1, progress / 0.34);
    const opacity = params.persistent ? 0.9 : (progress > 0.82 ? Math.max(0, (1 - progress) / 0.18) : 1);
    const shimmer = 0.78 + Math.sin(loopPhase(progress, 3)) * 0.16;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const shell = ctx.createRadialGradient(x, y, radius * 0.18, x, y, radius * (1.08 + reveal * 0.08));
    shell.addColorStop(0, colorWithAlpha(secondaryColor, opacity * 0.04 * reveal));
    shell.addColorStop(0.64, colorWithAlpha(color, opacity * 0.08 * reveal));
    shell.addColorStop(0.88, colorWithAlpha(secondaryColor, opacity * 0.18 * reveal));
    shell.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.3 + reveal * 0.82), 0, Math.PI * 2);
    ctx.fill();

    for (let ring = 0; ring < 3; ring++) {
        const local = Math.max(0, Math.min(1, (reveal - ring * 0.1) / 0.8));
        if (local <= 0) continue;
        ctx.strokeStyle = colorWithAlpha(ring === 0 ? secondaryColor : color, opacity * (0.44 - ring * 0.08) * shimmer);
        ctx.lineWidth = gridSize * (0.045 - ring * 0.008);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.48 + local * 0.55), 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 58; i++) {
        const seed = i * 7.1 + 3090.4;
        const angle = seededRandom(seed) * Math.PI * 2 + loopPhase(progress, 1 + (i % 2));
        const lane = radius * (0.76 + seededRandom(seed + 2.8) * 0.28) * reveal;
        const px = x + Math.cos(angle) * lane;
        const py = y + Math.sin(angle) * lane * 0.78;
        const alpha = opacity * reveal * (0.18 + seededRandom(seed + 4.9) * 0.36);
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(seed + 6.3) * 0.036), i % 5 === 0 ? secondaryColor : color, alpha, secondaryColor);
    }

    for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + loopPhase(progress);
        drawSpark(ctx, x + Math.cos(angle) * radius * 0.82, y + Math.sin(angle) * radius * 0.64, angle + Math.PI / 2, gridSize * 0.18, secondaryColor, opacity * reveal * 0.26, gridSize * 0.012);
    }

    ctx.restore();
};
