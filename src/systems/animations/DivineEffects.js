import { clamp01, colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

const drawTopDownLightFall = (ctx, {
    x,
    y,
    progress,
    gridSize,
    radius,
    color = '#ffd700',
    secondaryColor = '#ffffff',
    opacity = 1,
    seed = 1,
    warmth = 1,
    persistent = false
}) => {
    const pulse = persistent
        ? 0.5 + Math.sin(loopPhase(progress)) * 0.5
        : Math.sin(progress * Math.PI);
    const arrival = persistent ? 1 : Math.min(1, progress / 0.28);
    const fade = opacity;
    const poolRadius = radius * (0.72 + pulse * 0.16);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const pool = ctx.createRadialGradient(x, y, 0, x, y, poolRadius);
    pool.addColorStop(0, colorWithAlpha(secondaryColor, 0.78 * fade));
    pool.addColorStop(0.24, colorWithAlpha(color, 0.58 * fade));
    pool.addColorStop(0.62, colorWithAlpha(color, 0.22 * fade));
    pool.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(x, y, poolRadius, 0, Math.PI * 2);
    ctx.fill();

    const corona = persistent
        ? radius * (0.92 + Math.sin(loopPhase(progress, 2)) * 0.035)
        : radius * (0.24 + arrival * 0.72);
    const coronaAlpha = persistent
        ? (0.2 + Math.sin(loopPhase(progress, 2)) * 0.06) * fade
        : (1 - progress) * 0.55 * fade;
    ctx.strokeStyle = colorWithAlpha(secondaryColor, coronaAlpha);
    ctx.lineWidth = gridSize * 0.06;
    ctx.beginPath();
    ctx.arc(x, y, corona, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
        const ringProgress = persistent
            ? loopLife(progress, i * 0.23)
            : clamp01((progress - i * 0.13) / 0.68);
        if (ringProgress <= 0 || ringProgress >= 1) continue;
        const ringAlpha = persistent ? Math.sin(ringProgress * Math.PI) : 1 - ringProgress;
        ctx.strokeStyle = colorWithAlpha(i === 0 ? secondaryColor : color, ringAlpha * 0.34 * fade);
        ctx.lineWidth = gridSize * (0.045 - i * 0.008);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.2 + ringProgress * 0.86), 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 30; i++) {
        const angle = seededRandom(seed + i * 3.4) * Math.PI * 2;
        const lane = radius * (0.22 + seededRandom(seed + i * 5.8) * 0.68);
        const life = loopLife(progress, seededRandom(seed + i * 7.7), 1 + (i % 2));
        const shimmer = Math.sin(life * Math.PI);
        const px = x + Math.cos(angle) * lane;
        const py = y + Math.sin(angle) * lane;

        drawGlowParticle(ctx, px, py, gridSize * (0.025 + shimmer * 0.075), color, fade * shimmer * 0.55, secondaryColor);
    }

    for (let i = 0; i < 18; i++) {
        const angle = seededRandom(seed + i * 11.2) * Math.PI * 2;
        const inner = radius * (0.1 + seededRandom(seed + i * 13.5) * 0.34);
        const length = radius * (0.18 + seededRandom(seed + i * 15.7) * 0.28) * (0.45 + pulse * 0.55);
        const sx = x + Math.cos(angle) * inner;
        const sy = y + Math.sin(angle) * inner;
        drawSpark(ctx, sx, sy, angle, length, i % 3 === 0 ? secondaryColor : color, fade * (0.22 + pulse * 0.26) * warmth, 1.2);
    }

    ctx.restore();
};

export const renderDivinePillar = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    // Fade in then out
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    const color = params.color || '#ffd700'; // Gold
    const secondaryColor = params.secondaryColor || '#ffffff';
    const radius = (params.radius || 1.8) * gridSize;

    ctx.save();
    ctx.globalAlpha = opacity;

    drawTopDownLightFall(ctx, {
        x,
        y,
        progress,
        gridSize,
        radius,
        color,
        secondaryColor,
        opacity,
        seed: 80,
        warmth: 1.15
    });

    ctx.globalCompositeOperation = 'lighter';

    // Particles rising
    const particleCount = 46;
    for (let i = 0; i < particleCount; i++) {
        const life = (progress * 1.35 + seededRandom(i + 5.1)) % 1;
        const angle = seededRandom(i + 12.4) * Math.PI * 2;
        const dist = Math.sqrt(seededRandom(i + 19.7)) * radius * 0.82;
        const pX = x + Math.cos(angle) * dist;
        const pY = y + Math.sin(angle) * dist;

        drawGlowParticle(ctx, pX, pY, gridSize * (0.035 + seededRandom(i + 23.3) * 0.07), color, opacity * Math.sin(life * Math.PI) * 0.62, secondaryColor);
    }

    drawParticleBurst(ctx, {
        x,
        y,
        progress: Math.max(0, (progress - 0.15) / 0.85),
        count: 24,
        radius: radius * 1.05,
        color,
        secondaryColor,
        seed: 80,
        size: gridSize * 0.045,
        stretch: 0.75,
        alpha: opacity * 0.7
    });

    ctx.restore();
};

export const renderRestorativeGlow = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.8;

    // Smooth pulse: fade in -> sustain -> fade out
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.7 ? (1 - progress) / 0.3 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Main Glow
    const grad = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.8)'); // White core
    grad.addColorStop(0.4, colorWithAlpha(params.color || '#00ff00', 0.5)); // Green/Color mid
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI*2);
    ctx.fill();

    // Glitter Particles
    const particleCount = 46;

    for (let i = 0; i < particleCount; i++) {
        const pProgress = (progress * 1.8 + seededRandom(i + 40.2)) % 1;
        // Spiral rising
        const angle = (seededRandom(i + 47.8) * Math.PI * 2) + progress * Math.PI;
        const dist = radius * (0.2 + seededRandom(i + 52.5) * 0.9) * Math.sin(pProgress * Math.PI);
        const pX = x + Math.cos(angle) * dist;
        const pY = y + Math.sin(angle) * dist - (pProgress * gridSize * 0.9); // Float up slightly

        const size = gridSize * (0.035 + seededRandom(i + 61.9) * 0.05) * (1 - pProgress * 0.35);

        drawGlowParticle(ctx, pX, pY, size * 2.6, params.color || '#00ff00', opacity * (1 - pProgress) * 0.65, params.secondaryColor || '#ffffff');
    }

    ctx.restore();
};

export const renderSpectralHand = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    let x, y, angle = -Math.PI / 2;

    if (params.toX !== undefined) {
        const startX = params.fromX * gridSize + offsetX;
        const startY = params.fromY * gridSize + offsetY;
        const endX = params.toX * gridSize + offsetX;
        const endY = params.toY * gridSize + offsetY;
        const travel = clamp01(progress / 0.82);
        const easedTravel = 1 - Math.pow(1 - travel, 3);
        x = startX + (endX - startX) * easedTravel;
        y = startY + (endY - startY) * easedTravel;
        angle = Math.atan2(endY - startY, endX - startX);
    } else {
        x = params.x * gridSize + offsetX;
        y = params.y * gridSize + offsetY;
    }

    const color = params.color || '#7dd3fc';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const decayColor = '#172033';
    const opacity = progress < 0.08 ? progress / 0.08 : (progress > 0.86 ? Math.max(0, (1 - progress) / 0.14) : 1);
    const pulse = 0.72 + Math.sin(progress * Math.PI * 9) * 0.18;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y);
    ctx.rotate(angle);

    for (let i = 0; i < 64; i++) {
        const seed = i * 7.73 + 220.4;
        const life = (progress * (1.25 + seededRandom(seed) * 0.35) + seededRandom(seed + 1.9)) % 1;
        const behind = gridSize * (0.12 + life * 1.65);
        const side = (seededRandom(seed + 4.2) - 0.5) * gridSize * (0.16 + life * 0.72);
        const curl = Math.sin(life * Math.PI + i) * gridSize * 0.12;
        const px = -behind;
        const py = side + curl;
        const alpha = opacity * (1 - life) * (0.18 + seededRandom(seed + 7.8) * 0.35);
        const size = gridSize * (0.018 + seededRandom(seed + 10.1) * 0.04) * (1 - life * 0.35);
        drawGlowParticle(ctx, px, py, size * 2.4, i % 4 === 0 ? decayColor : color, alpha, secondaryColor);
        if (i % 9 === 0) {
            drawSpark(ctx, px, py, Math.PI + Math.sin(i) * 0.35, gridSize * (0.1 + life * 0.18), color, alpha * 0.75, gridSize * 0.012);
        }
    }

    const palmCount = 46;
    for (let i = 0; i < palmCount; i++) {
        const seed = i * 5.91 + 300.2;
        const theta = seededRandom(seed) * Math.PI * 2;
        const r = Math.sqrt(seededRandom(seed + 2.2));
        const px = gridSize * (0.02 + Math.cos(theta) * r * 0.16 + Math.sin(progress * 8 + i) * 0.012);
        const py = Math.sin(theta) * r * gridSize * 0.22;
        const alpha = opacity * pulse * (0.34 + seededRandom(seed + 5.4) * 0.42);
        const size = gridSize * (0.024 + seededRandom(seed + 7.1) * 0.045);
        drawGlowParticle(ctx, px, py, size * 2.3, i % 5 === 0 ? secondaryColor : color, alpha, secondaryColor);
    }

    const fingers = [
        { y: -0.19, length: 0.48, curl: -0.04 },
        { y: -0.07, length: 0.56, curl: -0.015 },
        { y: 0.06, length: 0.52, curl: 0.02 },
        { y: 0.18, length: 0.42, curl: 0.055 }
    ];

    fingers.forEach((finger, fingerIndex) => {
        for (let j = 0; j < 15; j++) {
            const seed = 410.7 + fingerIndex * 31 + j * 4.6;
            const t = j / 14;
            const curl = Math.sin(progress * 9 + fingerIndex) * 0.035 + finger.curl;
            const px = gridSize * (0.13 + t * finger.length + (seededRandom(seed) - 0.5) * 0.045);
            const py = gridSize * (finger.y + Math.sin(t * Math.PI) * curl + (seededRandom(seed + 2.1) - 0.5) * 0.055);
            const tipBoost = t > 0.78 ? 1.25 : 1;
            const alpha = opacity * (0.38 + t * 0.45) * tipBoost;
            const size = gridSize * (0.018 + seededRandom(seed + 4.9) * 0.03) * tipBoost;
            drawGlowParticle(ctx, px, py, size * 2.2, j % 4 === 0 ? secondaryColor : color, alpha, secondaryColor);
        }
    });

    for (let j = 0; j < 18; j++) {
        const seed = 520.5 + j * 6.2;
        const t = j / 17;
        const px = gridSize * (0.03 + t * 0.32);
        const py = gridSize * (0.2 + t * 0.22 + Math.sin(progress * 8 + j) * 0.025);
        const alpha = opacity * (0.34 + t * 0.42);
        drawGlowParticle(ctx, px, py, gridSize * (0.024 + seededRandom(seed) * 0.03), j % 3 === 0 ? secondaryColor : color, alpha, secondaryColor);
    }

    if (progress > 0.72 && params.toX !== undefined) {
        const burstProgress = clamp01((progress - 0.72) / 0.28);
        drawParticleBurst(ctx, {
            x: gridSize * 0.42,
            y: 0,
            progress: burstProgress,
            count: 28,
            radius: gridSize * 0.65,
            color,
            secondaryColor,
            seed: 636.4,
            size: gridSize * 0.026,
            stretch: 0.62,
            alpha: opacity * 0.8
        });
    }

    ctx.restore();
};

export const renderDarkTendrils = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 1) * gridSize;
    const color = params.color || '#4b0082';
    const secondaryColor = params.secondaryColor || '#05020a';
    const fade = progress < 0.14 ? progress / 0.14 : Math.max(0, (1 - progress) / 0.34);
    const burst = Math.sin(Math.min(1, progress * 1.18) * Math.PI);

    ctx.save();

    const voidRadius = radius * (0.28 + progress * 0.34);
    const voidGradient = ctx.createRadialGradient(x, y, 0, x, y, voidRadius);
    voidGradient.addColorStop(0, colorWithAlpha('#020008', fade * 0.82));
    voidGradient.addColorStop(0.48, colorWithAlpha(secondaryColor, fade * 0.46));
    voidGradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = voidGradient;
    ctx.beginPath();
    ctx.arc(x, y, voidRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const tendrils = 14;
    for (let i = 0; i < tendrils; i++) {
        const baseAngle = (i / tendrils) * Math.PI * 2 + seededRandom(i + 710.4) * 0.24;
        const grow = Math.min(1, progress * (2.3 + seededRandom(i + 716.8) * 0.7));
        const reach = radius * grow * (0.72 + seededRandom(i + 723.1) * 0.42);
        const curl = Math.sin(progress * 10 + i * 1.7) * 0.26;
        const lashAlpha = fade * (0.34 + seededRandom(i + 729.3) * 0.32);
        const sx = x + Math.cos(baseAngle) * gridSize * 0.12;
        const sy = y + Math.sin(baseAngle) * gridSize * 0.12;
        const ex = x + Math.cos(baseAngle + curl) * reach;
        const ey = y + Math.sin(baseAngle + curl) * reach;
        const mx = x + Math.cos(baseAngle + curl * 1.8) * reach * 0.54 + Math.cos(baseAngle + Math.PI / 2) * gridSize * 0.14;
        const my = y + Math.sin(baseAngle + curl * 1.8) * reach * 0.54 + Math.sin(baseAngle + Math.PI / 2) * gridSize * 0.14;

        ctx.globalAlpha = lashAlpha * 0.48;
        ctx.strokeStyle = color;
        ctx.lineWidth = gridSize * (0.028 + seededRandom(i + 735.6) * 0.022);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();

        const lashMotes = 6;
        for (let j = 0; j < lashMotes; j++) {
            const t = (j + 1) / lashMotes;
            const inv = 1 - t;
            const px = inv * inv * sx + 2 * inv * t * mx + t * t * ex;
            const py = inv * inv * sy + 2 * inv * t * my + t * t * ey;
            const side = Math.sin(progress * 12 + i + j) * gridSize * 0.035;
            drawGlowParticle(
                ctx,
                px + Math.cos(baseAngle + Math.PI / 2) * side,
                py + Math.sin(baseAngle + Math.PI / 2) * side,
                gridSize * (0.026 + t * 0.028),
                j % 3 === 0 ? '#a78bfa' : color,
                lashAlpha * (0.3 + t * 0.38),
                '#ede9fe'
            );
        }

        if (i % 3 === 0) {
            drawSpark(ctx, ex, ey, baseAngle + Math.PI + curl, gridSize * 0.2, '#c4b5fd', fade * 0.36, gridSize * 0.014);
        }
    }

    const moteCount = 68;
    for (let i = 0; i < moteCount; i++) {
        const seed = i + 742.5;
        const life = (progress * (1.25 + seededRandom(seed) * 0.55) + seededRandom(seed + 5.8)) % 1;
        const angle = seededRandom(i + 748.9) * Math.PI * 2 + Math.sin(progress * 7 + i) * 0.14;
        const dist = radius * (0.16 + life * 0.92) * (0.7 + seededRandom(i + 755.2) * 0.36);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        const alpha = fade * (1 - life) * (0.16 + seededRandom(seed + 12.1) * 0.34);
        const size = gridSize * (0.018 + seededRandom(i + 761.4) * 0.04) * (0.75 + burst * 0.45);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = i % 4 === 0 ? '#c4b5fd' : color;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let ring = 0; ring < 2; ring++) {
        const ringProgress = Math.min(1, progress * 1.2 - ring * 0.22);
        if (ringProgress > 0) {
            ctx.globalAlpha = fade * (1 - ringProgress) * 0.24;
            ctx.strokeStyle = ring === 0 ? '#c4b5fd' : color;
            ctx.lineWidth = gridSize * 0.022;
            ctx.beginPath();
            ctx.arc(x, y, radius * (0.22 + ringProgress * 0.78), 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    ctx.restore();
};

export const renderBigbysHand = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const hasTarget = Number.isFinite(params.targetX) && Number.isFinite(params.targetY);
    const targetX = hasTarget ? params.targetX * gridSize + offsetX : x + gridSize * 1.3;
    const targetY = hasTarget ? params.targetY * gridSize + offsetY : y;
    const color = params.color || '#7dd3fc';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const opacity = params.persistent ? 0.96 : (progress < 0.16 ? progress / 0.16 : Math.max(0, (1 - progress) / 0.18));
    const angle = Math.atan2(targetY - y, targetX - x);
    const pulse = 0.82 + Math.sin(progress * Math.PI * 4) * 0.12;
    const windup = hasTarget ? clamp01(progress / 0.3) : 0;
    const strike = hasTarget ? clamp01((progress - 0.3) / 0.34) : 0;
    const settle = hasTarget ? clamp01((progress - 0.68) / 0.32) : 0;
    const reach = hasTarget
        ? (-0.34 * Math.sin(windup * Math.PI) + Math.sin(strike * Math.PI) * 0.62) * (1 - settle * 0.75)
        : 0;
    const handX = x + Math.cos(angle) * gridSize * reach;
    const handY = y + Math.sin(angle) * gridSize * reach + Math.sin(progress * Math.PI * 2) * gridSize * 0.05;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const baseRadius = gridSize * 0.78;
    const baseGradient = ctx.createRadialGradient(x, y, baseRadius * 0.2, x, y, baseRadius);
    baseGradient.addColorStop(0, colorWithAlpha(color, opacity * 0.16));
    baseGradient.addColorStop(0.68, colorWithAlpha(color, opacity * 0.08));
    baseGradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = baseGradient;
    ctx.beginPath();
    ctx.arc(x, y, baseRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.5);
    ctx.lineWidth = gridSize * 0.03;
    ctx.beginPath();
    ctx.arc(x, y, gridSize * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    if (hasTarget && progress > 0.26 && progress < 0.76) {
        const trail = Math.sin(clamp01((progress - 0.26) / 0.5) * Math.PI);
        for (let i = 0; i < 48; i++) {
            const seed = i * 5.6 + 2340.3;
            const t = i / 47;
            const arc = angle - 1.1 + t * 2.15;
            const radius = gridSize * (0.72 + seededRandom(seed) * 0.24);
            const px = x + Math.cos(arc) * radius + Math.cos(angle) * gridSize * 0.28;
            const py = y + Math.sin(arc) * radius * 0.72 + Math.sin(angle) * gridSize * 0.28;
            const alpha = opacity * trail * (0.22 + seededRandom(seed + 1.4) * 0.42) * (1 - t * 0.35);
            drawGlowParticle(ctx, px, py, gridSize * (0.024 + seededRandom(seed + 2.8) * 0.045), i % 4 === 0 ? secondaryColor : color, alpha, secondaryColor);
        }
    }

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(angle);

    for (let i = 0; i < 92; i++) {
        const seed = i * 4.7 + 2400.8;
        const theta = seededRandom(seed) * Math.PI * 2;
        const r = Math.sqrt(seededRandom(seed + 1.9));
        const px = Math.cos(theta) * r * gridSize * 0.34;
        const py = Math.sin(theta) * r * gridSize * 0.46;
        const alpha = opacity * pulse * (0.28 + seededRandom(seed + 3.2) * 0.48);
        drawGlowParticle(ctx, px, py, gridSize * (0.024 + seededRandom(seed + 4.6) * 0.052), i % 6 === 0 ? secondaryColor : color, alpha, secondaryColor);
    }

    const fingers = [
        { y: -0.36, length: 0.72, curl: -0.05 },
        { y: -0.15, length: 0.86, curl: -0.02 },
        { y: 0.08, length: 0.8, curl: 0.02 },
        { y: 0.3, length: 0.64, curl: 0.06 }
    ];

    fingers.forEach((finger, fingerIndex) => {
        for (let j = 0; j < 18; j++) {
            const seed = 2490.5 + fingerIndex * 41 + j * 5.2;
            const t = j / 17;
            const curl = finger.curl + Math.sin(loopPhase(progress) + fingerIndex) * 0.035;
            const px = gridSize * (0.18 + t * finger.length + (seededRandom(seed) - 0.5) * 0.05);
            const py = gridSize * (finger.y + Math.sin(t * Math.PI) * curl + (seededRandom(seed + 2.1) - 0.5) * 0.06);
            const tip = t > 0.78 ? 1.25 : 1;
            const alpha = opacity * (0.3 + t * 0.5) * tip;
            drawGlowParticle(ctx, px, py, gridSize * (0.02 + seededRandom(seed + 4.4) * 0.034) * tip, j % 4 === 0 ? secondaryColor : color, alpha, secondaryColor);
        }
    });

    for (let j = 0; j < 24; j++) {
        const seed = 2600.1 + j * 6.1;
        const t = j / 23;
        const px = gridSize * (-0.24 + t * 0.42);
        const py = gridSize * (0.26 + t * 0.28 + Math.sin(loopPhase(progress, 2) + j) * 0.025);
        drawGlowParticle(ctx, px, py, gridSize * (0.024 + seededRandom(seed) * 0.034), j % 3 === 0 ? secondaryColor : color, opacity * (0.32 + t * 0.38), secondaryColor);
    }

    ctx.restore();

    if (hasTarget && progress > 0.48 && progress < 0.82) {
        const local = clamp01((progress - 0.48) / 0.34);
        drawParticleBurst(ctx, {
            x: targetX,
            y: targetY,
            progress: local,
            count: 34,
            radius: gridSize * 0.95,
            color,
            secondaryColor,
            seed: 2660,
            size: gridSize * 0.034,
            alpha: opacity * 0.78
        });
    }

    ctx.restore();
};

export const renderSanctuaryShield = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.6;

    const opacity = params.persistent ? 1 : (progress < 0.1 ? progress / 0.1 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));

    ctx.save();
    ctx.globalAlpha = opacity;

    // Shield shimmer
    ctx.strokeStyle = params.color || '#ffd700'; // Gold
    ctx.lineWidth = 2;
    ctx.shadowColor = params.secondaryColor || '#ffffff';
    ctx.shadowBlur = 5;

    // Draw hexagon or circle shield
    ctx.beginPath();
    // Rotate
    const rot = loopPhase(progress);
    const sides = 6;
    for (let i = 0; i <= sides; i++) {
        const angle = rot + (i / sides) * Math.PI * 2;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (i===0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner fill
    ctx.globalAlpha = opacity * 0.1; // Reduce alpha for fill
    ctx.fillStyle = params.color || '#ffd700';
    ctx.fill();

    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
        const life = loopLife(progress, seededRandom(i + 144.2), 1 + (i % 2));
        const angle = rot + seededRandom(i + 150.7) * Math.PI * 2;
        const sparkRadius = radius * (0.74 + seededRandom(i + 156.9) * 0.35);
        const px = x + Math.cos(angle) * sparkRadius;
        const py = y + Math.sin(angle) * sparkRadius;

        const sparkAlpha = Math.sin(life * Math.PI);
        drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * 0.18 * (1 - life), params.secondaryColor || '#ffffff', opacity * sparkAlpha * 0.7, 1.4);
        drawGlowParticle(ctx, px, py, gridSize * 0.06, params.color || '#ffd700', opacity * sparkAlpha * 0.55, '#ffffff');
    }

    ctx.restore();
};

export const renderMoonbeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 1.25) * gridSize;

    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));

    ctx.save();
    ctx.globalAlpha = opacity;

    const color = params.color || '#e0e0ff'; // Pale blue/silver
    const secondaryColor = params.secondaryColor || '#ffffff';

    drawTopDownLightFall(ctx, {
        x,
        y,
        progress,
        gridSize,
        radius,
        color,
        secondaryColor,
        opacity,
        seed: 170,
        warmth: 0.72,
        persistent: params.persistent
    });

    ctx.globalCompositeOperation = 'lighter';

    // Floating motes
    const motes = 58;
    for (let i = 0; i < motes; i++) {
        const life = loopLife(progress, seededRandom(i + 170.1), 1 + (i % 2));
        const angle = seededRandom(i + 176.3) * Math.PI * 2 + loopPhase(progress);
        const dist = radius * Math.sqrt(seededRandom(i + 182.6)) * (0.28 + life * 0.65);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        const moteAlpha = opacity * (0.26 + seededRandom(i + 188.6) * 0.44) * Math.sin(life * Math.PI);

        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(i + 190.9) * 0.05), color, moteAlpha, secondaryColor);
    }

    ctx.restore();
};

export const renderSacredFlame = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    const color = params.color || '#ffd700';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const radius = gridSize * 0.9;

    drawTopDownLightFall(ctx, {
        x,
        y,
        progress,
        gridSize,
        radius,
        color,
        secondaryColor,
        opacity,
        seed: 206,
        warmth: 1.05
    });

    // Impact ring
    if (progress > 0.4) {
        ctx.beginPath();
        ctx.arc(x, y, gridSize * 1.1 * ((progress - 0.4) / 0.6), 0, Math.PI*2);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.72);
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.globalCompositeOperation = 'lighter';
    const particleCount = 42;
    for (let i = 0; i < particleCount; i++) {
        const life = (progress * 1.45 + seededRandom(i + 206.3) * 0.28) % 1;
        const angle = seededRandom(i + 211.7) * Math.PI * 2;
        const dist = radius * Math.sqrt(seededRandom(i + 218.8)) * (0.18 + life * 0.8);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        const flameAlpha = opacity * (1 - Math.abs(life - 0.72)) * 0.5;

        drawGlowParticle(ctx, px, py, gridSize * (0.04 + seededRandom(i + 224.8) * 0.07), color, flameAlpha, secondaryColor);
    }

    ctx.restore();
};

export const renderHealingPulse = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = gridSize * 1.5;
    const currentRadius = maxRadius * progress;
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Expanding ring
    ctx.strokeStyle = params.color || '#00ff00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Floating '+' signs
    const count = 6;
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + progress;
        const dist = currentRadius * 0.7;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;

        ctx.fillStyle = params.secondaryColor || '#ffffff';
        const size = 6;

        ctx.save();
        ctx.translate(px, py);
        ctx.fillRect(-size/2, -size/6, size, size/3);
        ctx.fillRect(-size/6, -size/2, size/3, size);
        ctx.restore();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
        const life = (progress * 1.4 + seededRandom(i + 230.2) * 0.45) % 1;
        const angle = seededRandom(i + 236.4) * Math.PI * 2 + progress * 0.8;
        const dist = maxRadius * Math.sqrt(seededRandom(i + 242.9)) * (0.3 + life * 0.75);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist - life * gridSize * 0.75;

        drawGlowParticle(ctx, px, py, gridSize * 0.055 * (1 - life * 0.25), params.color || '#00ff00', opacity * (1 - life) * 0.72, params.secondaryColor || '#ffffff');
    }

    ctx.restore();
};

const SPIRITUAL_WEAPON_STRIKE_PROFILES = Object.freeze({
    mace: Object.freeze({
        duration: 760,
        windupEnd: 0.27,
        contact: 0.52,
        impactEnd: 0.7,
        recoverStart: 0.69,
        style: 'sweep',
        trailCount: 22,
        trailSpan: 0.78,
        trailSpread: 0.075,
        tipLength: 0.39,
        attackEase: 'out',
        windup: { travel: -0.13, side: -0.12, angle: -1.28, scaleX: 1.08, scaleY: 1.08, lift: 0.03 },
        contactState: { travel: 0.38, side: 0.08, angle: 0.86, scaleX: 1, scaleY: 1, lift: 0 },
        recoil: { travel: 0.07, side: 0.03, angle: 0.16, lift: 0.035 }
    }),
    hammer: Object.freeze({
        duration: 900,
        windupEnd: 0.37,
        contact: 0.62,
        impactEnd: 0.79,
        recoverStart: 0.76,
        style: 'crush',
        trailCount: 18,
        trailSpan: 0.9,
        trailSpread: 0.09,
        tipLength: 0.34,
        attackEase: 'in',
        windup: { travel: -0.1, side: 0, angle: -0.15, scaleX: 1.28, scaleY: 1.28, lift: 0.2 },
        contactState: { travel: 0.4, side: 0, angle: 0.05, scaleX: 1.08, scaleY: 0.92, lift: 0 },
        recoil: { travel: 0.1, side: 0, angle: -0.08, lift: 0.07 }
    }),
    sword: Object.freeze({
        duration: 680,
        windupEnd: 0.21,
        contact: 0.46,
        impactEnd: 0.61,
        recoverStart: 0.62,
        style: 'slash',
        trailCount: 24,
        trailSpan: 0.72,
        trailSpread: 0.04,
        tipLength: 0.49,
        attackEase: 'out',
        windup: { travel: -0.1, side: -0.16, angle: -1.42, scaleX: 1, scaleY: 1.08, lift: 0.025 },
        contactState: { travel: 0.34, side: 0.14, angle: 1.08, scaleX: 1, scaleY: 1.04, lift: 0 },
        recoil: { travel: 0.04, side: 0.03, angle: 0.12, lift: 0.02 }
    }),
    spear: Object.freeze({
        duration: 620,
        windupEnd: 0.25,
        contact: 0.48,
        impactEnd: 0.59,
        recoverStart: 0.59,
        style: 'thrust',
        trailCount: 20,
        trailSpan: 0.84,
        trailSpread: 0.025,
        tipLength: 0.55,
        attackEase: 'inOut',
        windup: { travel: -0.29, side: 0, angle: -0.03, scaleX: 0.98, scaleY: 1.04, lift: 0 },
        contactState: { travel: 0.46, side: 0, angle: 0.02, scaleX: 0.96, scaleY: 1.13, lift: 0 },
        recoil: { travel: 0.12, side: 0, angle: 0, lift: 0.015 }
    }),
    axe: Object.freeze({
        duration: 820,
        windupEnd: 0.31,
        contact: 0.57,
        impactEnd: 0.73,
        recoverStart: 0.72,
        style: 'cleave',
        trailCount: 22,
        trailSpan: 0.8,
        trailSpread: 0.085,
        tipLength: 0.39,
        attackEase: 'in',
        windup: { travel: -0.13, side: -0.11, angle: -1.5, scaleX: 1.1, scaleY: 1.12, lift: 0.04 },
        contactState: { travel: 0.39, side: 0.09, angle: 0.7, scaleX: 1.03, scaleY: 1.02, lift: 0 },
        recoil: { travel: 0.08, side: 0.04, angle: 0.18, lift: 0.04 }
    })
});

const getSpiritualWeaponProfile = (weaponType) => (
    SPIRITUAL_WEAPON_STRIKE_PROFILES[weaponType] || SPIRITUAL_WEAPON_STRIKE_PROFILES.mace
);

export const getSpiritualWeaponStrikeTiming = (weaponType = 'mace') => {
    const profile = getSpiritualWeaponProfile(weaponType.toLowerCase());
    return { duration: profile.duration, contact: profile.contact };
};

const interpolateStrikeState = (from, to, progress) => ({
    travel: from.travel + (to.travel - from.travel) * progress,
    side: from.side + (to.side - from.side) * progress,
    angle: from.angle + (to.angle - from.angle) * progress,
    scaleX: from.scaleX + (to.scaleX - from.scaleX) * progress,
    scaleY: from.scaleY + (to.scaleY - from.scaleY) * progress,
    lift: from.lift + (to.lift - from.lift) * progress
});

const IDLE_STRIKE_STATE = Object.freeze({
    travel: 0,
    side: 0,
    angle: 0,
    scaleX: 1,
    scaleY: 1,
    lift: 0
});

const getSpiritualWeaponMotion = (weaponType, progress) => {
    const profile = getSpiritualWeaponProfile(weaponType);
    const easeInOutSine = (value) => -(Math.cos(Math.PI * clamp01(value)) - 1) / 2;
    const easeInCubic = (value) => Math.pow(clamp01(value), 3);
    const easeOutCubic = (value) => 1 - Math.pow(1 - clamp01(value), 3);
    let state;
    let phase = 'idle';
    let windupProgress = 0;
    let attackProgress = 0;

    if (progress < profile.windupEnd) {
        windupProgress = easeInOutSine(progress / profile.windupEnd);
        state = interpolateStrikeState(IDLE_STRIKE_STATE, profile.windup, windupProgress);
        phase = 'windup';
    } else if (progress < profile.contact) {
        const rawAttack = clamp01((progress - profile.windupEnd) / (profile.contact - profile.windupEnd));
        attackProgress = profile.attackEase === 'in'
            ? easeInCubic(rawAttack)
            : profile.attackEase === 'inOut'
                ? easeInOutSine(rawAttack)
                : easeOutCubic(rawAttack);
        state = interpolateStrikeState(profile.windup, profile.contactState, attackProgress);
        phase = 'attack';
        windupProgress = 1;
    } else if (progress < profile.recoverStart) {
        const reboundProgress = clamp01((progress - profile.contact) / Math.max(0.01, profile.recoverStart - profile.contact));
        const rebound = Math.sin(reboundProgress * Math.PI);
        state = {
            ...profile.contactState,
            travel: profile.contactState.travel - profile.recoil.travel * rebound,
            side: profile.contactState.side + profile.recoil.side * rebound,
            angle: profile.contactState.angle + profile.recoil.angle * rebound,
            lift: profile.contactState.lift + profile.recoil.lift * rebound,
            scaleX: profile.contactState.scaleX + rebound * 0.045,
            scaleY: profile.contactState.scaleY + rebound * 0.045
        };
        phase = 'impact';
        windupProgress = 1;
        attackProgress = 1;
    } else {
        const recovery = easeInOutSine((progress - profile.recoverStart) / Math.max(0.01, 1 - profile.recoverStart));
        state = interpolateStrikeState(profile.contactState, IDLE_STRIKE_STATE, recovery);
        phase = 'recovery';
        windupProgress = 1;
        attackProgress = 1;
    }

    return {
        ...state,
        phase,
        windupProgress,
        attackProgress,
        impactLife: progress >= profile.contact && progress <= profile.impactEnd
            ? clamp01((progress - profile.contact) / (profile.impactEnd - profile.contact))
            : -1
    };
};

const getSpiritualWeaponTipPoint = ({
    weaponType,
    progress,
    x,
    baseHoverY,
    gridSize,
    directionX,
    directionY,
    normalX,
    normalY,
    strikeAngle
}) => {
    const profile = getSpiritualWeaponProfile(weaponType);
    const motion = getSpiritualWeaponMotion(weaponType, progress);
    const pivotX = x + directionX * motion.travel * gridSize + normalX * motion.side * gridSize;
    const pivotY = baseHoverY + directionY * motion.travel * gridSize + normalY * motion.side * gridSize - motion.lift * gridSize;
    const rotation = strikeAngle + Math.PI / 2 + motion.angle;
    const tipDistance = profile.tipLength * gridSize * motion.scaleY;

    return {
        x: pivotX + Math.sin(rotation) * tipDistance,
        y: pivotY - Math.cos(rotation) * tipDistance,
        rotation
    };
};

const drawSpiritualWeaponTrail = (ctx, {
    weaponType,
    progress,
    motion,
    x,
    baseHoverY,
    gridSize,
    directionX,
    directionY,
    normalX,
    normalY,
    strikeAngle,
    color,
    secondaryColor,
    opacity
}) => {
    const profile = getSpiritualWeaponProfile(weaponType);
    if (progress < profile.windupEnd || progress > profile.impactEnd) return;

    const trailHead = progress < profile.contact ? motion.attackProgress : 1;
    const trailFade = progress < profile.contact
        ? clamp01(trailHead / 0.16)
        : 1 - clamp01((progress - profile.contact) / (profile.impactEnd - profile.contact));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < profile.trailCount; i++) {
        const tailPosition = i / Math.max(1, profile.trailCount - 1);
        const pathProgress = trailHead - tailPosition * profile.trailSpan;
        if (pathProgress < 0) continue;

        const sampleProgress = profile.windupEnd + (profile.contact - profile.windupEnd) * pathProgress;
        const point = getSpiritualWeaponTipPoint({
            weaponType,
            progress: sampleProgress,
            x,
            baseHoverY,
            gridSize,
            directionX,
            directionY,
            normalX,
            normalY,
            strikeAngle
        });
        const seed = 510.4 + i * 7.13 + weaponType.length * 19;
        const spread = profile.trailSpread * gridSize * (0.25 + tailPosition * 0.75);
        const jitterX = (seededRandom(seed) - 0.5) * spread;
        const jitterY = (seededRandom(seed + 2.8) - 0.5) * spread;
        const tailFade = Math.pow(1 - tailPosition, 1.35) * trailFade;
        const sharpTrail = profile.style === 'slash' || profile.style === 'thrust';
        const particleSize = gridSize * (sharpTrail ? 0.018 : 0.025) * (0.65 + tailFade * 0.75);
        const particleColor = i % 4 === 0 ? secondaryColor : color;

        drawGlowParticle(ctx, point.x + jitterX, point.y + jitterY, particleSize * 2.2, particleColor, opacity * tailFade * 0.62, secondaryColor);

        if ((sharpTrail && i % 3 === 0) || (!sharpTrail && i % 6 === 0)) {
            const sparkAngle = profile.style === 'thrust'
                ? strikeAngle
                : point.rotation - Math.PI / 2;
            drawSpark(
                ctx,
                point.x + jitterX,
                point.y + jitterY,
                sparkAngle,
                gridSize * (sharpTrail ? 0.18 : 0.13) * (0.5 + tailFade),
                secondaryColor,
                opacity * tailFade * 0.48,
                gridSize * 0.009
            );
        }

        if (profile.style === 'cleave' && i % 4 === 0) {
            const lane = (seededRandom(seed + 6.2) - 0.5) * gridSize * 0.14;
            drawGlowParticle(
                ctx,
                point.x + normalX * lane,
                point.y + normalY * lane,
                particleSize * 2,
                color,
                opacity * tailFade * 0.36,
                secondaryColor
            );
        }
    }

    ctx.restore();
};

const drawSpiritualWeaponWindup = (ctx, {
    weaponType,
    motion,
    weaponX,
    weaponY,
    strikeAngle,
    gridSize,
    color,
    secondaryColor,
    opacity
}) => {
    if (motion.phase !== 'windup') return;

    const charge = motion.windupProgress;
    const count = weaponType === 'hammer' ? 14 : weaponType === 'spear' ? 10 : 12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < count; i++) {
        const seed = 620.8 + i * 5.7 + weaponType.length * 23;
        let px;
        let py;

        if (weaponType === 'spear') {
            const lane = (i % 2 === 0 ? -1 : 1) * gridSize * (0.055 + seededRandom(seed) * 0.035);
            const along = gridSize * (0.18 + seededRandom(seed + 2.4) * 0.48) * (1 - charge * 0.7);
            px = weaponX - Math.cos(strikeAngle) * along - Math.sin(strikeAngle) * lane;
            py = weaponY - Math.sin(strikeAngle) * along + Math.cos(strikeAngle) * lane;
        } else {
            const angle = seededRandom(seed) * Math.PI * 2 + charge * Math.PI * (weaponType === 'hammer' ? 1 : 2);
            const radius = gridSize * (0.42 - charge * 0.24) * (0.7 + seededRandom(seed + 3.6) * 0.45);
            px = weaponX + Math.cos(angle) * radius;
            py = weaponY + Math.sin(angle) * radius * 0.72;
        }

        const alpha = Math.sin(charge * Math.PI) * (0.28 + seededRandom(seed + 8.1) * 0.38);
        drawGlowParticle(ctx, px, py, gridSize * (weaponType === 'hammer' ? 0.055 : 0.038), color, opacity * alpha, secondaryColor);
    }

    ctx.restore();
};

const drawSpiritualWeaponImpact = (ctx, {
    weaponType,
    impactLife,
    targetX,
    targetY,
    strikeAngle,
    directionX,
    directionY,
    normalX,
    normalY,
    gridSize,
    color,
    secondaryColor,
    opacity
}) => {
    if (impactLife < 0 || impactLife > 1) return;

    const fade = 1 - impactLife;
    const flashRadius = gridSize * (0.13 + impactLife * 0.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const flash = ctx.createRadialGradient(targetX, targetY, 0, targetX, targetY, flashRadius);
    flash.addColorStop(0, colorWithAlpha(secondaryColor, opacity * fade * 0.95));
    flash.addColorStop(0.45, colorWithAlpha(color, opacity * fade * 0.6));
    flash.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(targetX, targetY, flashRadius, 0, Math.PI * 2);
    ctx.fill();

    if (weaponType === 'hammer') {
        drawParticleBurst(ctx, {
            x: targetX,
            y: targetY,
            progress: impactLife,
            count: 26,
            radius: gridSize * 0.72,
            color,
            secondaryColor,
            seed: 742.2,
            size: gridSize * 0.055,
            stretch: 0.72,
            alpha: opacity
        });
        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * fade * 0.68);
        ctx.lineWidth = gridSize * (0.055 - impactLife * 0.025);
        ctx.beginPath();
        ctx.ellipse(targetX, targetY, gridSize * (0.15 + impactLife * 0.62), gridSize * (0.1 + impactLife * 0.38), strikeAngle, 0, Math.PI * 2);
        ctx.stroke();
    } else if (weaponType === 'sword') {
        for (let i = 0; i < 24; i++) {
            const seed = 760.5 + i * 4.3;
            const lane = (seededRandom(seed) - 0.5) * gridSize * (0.28 + impactLife * 0.85);
            const forward = (seededRandom(seed + 3.1) - 0.35) * gridSize * 0.2;
            const px = targetX + normalX * lane + directionX * forward;
            const py = targetY + normalY * lane + directionY * forward;
            drawSpark(ctx, px, py, strikeAngle + Math.PI / 2, gridSize * (0.16 + fade * 0.2), i % 3 === 0 ? secondaryColor : color, opacity * fade * 0.76, gridSize * 0.012);
        }
    } else if (weaponType === 'spear') {
        for (let i = 0; i < 22; i++) {
            const seed = 790.1 + i * 5.2;
            const distance = gridSize * (0.08 + seededRandom(seed) * 0.72) * impactLife;
            const spread = (seededRandom(seed + 2.7) - 0.5) * gridSize * 0.25 * impactLife;
            const px = targetX + directionX * distance + normalX * spread;
            const py = targetY + directionY * distance + normalY * spread;
            drawSpark(ctx, px, py, strikeAngle, gridSize * (0.13 + fade * 0.2), i % 4 === 0 ? secondaryColor : color, opacity * fade * 0.78, gridSize * 0.01);
        }
    } else if (weaponType === 'axe') {
        for (let i = 0; i < 26; i++) {
            const seed = 820.6 + i * 6.4;
            const fanAngle = strikeAngle - 0.95 + seededRandom(seed) * 1.9;
            const distance = gridSize * (0.12 + seededRandom(seed + 3.8) * 0.58) * impactLife;
            const px = targetX + Math.cos(fanAngle) * distance;
            const py = targetY + Math.sin(fanAngle) * distance;
            drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 7.1) * 0.045), i % 5 === 0 ? secondaryColor : color, opacity * fade * 0.78, secondaryColor);
            if (i % 5 === 0) {
                drawSpark(ctx, px, py, fanAngle, gridSize * 0.2, secondaryColor, opacity * fade * 0.58, gridSize * 0.014);
            }
        }
    } else {
        drawParticleBurst(ctx, {
            x: targetX,
            y: targetY,
            progress: impactLife,
            count: 22,
            radius: gridSize * 0.56,
            color,
            secondaryColor,
            seed: 715.3,
            size: gridSize * 0.045,
            stretch: 0.86,
            alpha: opacity
        });
        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * fade * 0.6);
        ctx.lineWidth = gridSize * 0.035;
        ctx.beginPath();
        ctx.arc(targetX, targetY, gridSize * (0.12 + impactLife * 0.48), 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
};

export const renderSpiritualWeapon = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const hasStrikeTarget = params.strike && Number.isFinite(params.targetX) && Number.isFinite(params.targetY);
    const targetX = hasStrikeTarget ? params.targetX * gridSize + offsetX : x;
    const targetY = hasStrikeTarget ? params.targetY * gridSize + offsetY : y;
    const color = params.color || '#add8e6';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const weaponType = (params.weaponType || params.form || 'mace').toLowerCase();
    const opacity = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1));
    const tokenRadius = gridSize * 0.42;
    const strikeAngle = Math.atan2(targetY - y, targetX - x);
    const directionX = hasStrikeTarget ? Math.cos(strikeAngle) : 1;
    const directionY = hasStrikeTarget ? Math.sin(strikeAngle) : 0;
    const normalX = -directionY;
    const normalY = directionX;
    const motion = hasStrikeTarget ? getSpiritualWeaponMotion(weaponType, progress) : IDLE_STRIKE_STATE;
    const bobStrength = hasStrikeTarget ? 1 - motion.attackProgress * 0.72 : 1;
    const bob = Math.sin(progress * Math.PI * 4) * gridSize * 0.045 * bobStrength;
    const baseHoverY = y - gridSize * 0.04 + bob;
    const weaponX = x + directionX * motion.travel * gridSize + normalX * motion.side * gridSize;
    const weaponY = baseHoverY + directionY * motion.travel * gridSize + normalY * motion.side * gridSize - motion.lift * gridSize;
    const swingAngle = hasStrikeTarget
        ? strikeAngle + Math.PI / 2 + motion.angle
        : -0.72 + Math.sin(progress * Math.PI * 2) * 0.12;

    ctx.save();
    ctx.globalAlpha = opacity;

    if (params.showTokenBase !== false) {
        const baseGradient = ctx.createRadialGradient(x, y, tokenRadius * 0.18, x, y, tokenRadius);
        baseGradient.addColorStop(0, colorWithAlpha(color, 0.16));
        baseGradient.addColorStop(0.68, colorWithAlpha(color, 0.08));
        baseGradient.addColorStop(1, colorWithAlpha(color, 0));
        ctx.fillStyle = baseGradient;
        ctx.beginPath();
        ctx.arc(x, y, tokenRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.72);
        ctx.lineWidth = gridSize * 0.035;
        ctx.shadowColor = color;
        ctx.shadowBlur = gridSize * 0.14;
        ctx.beginPath();
        ctx.arc(x, y, tokenRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = colorWithAlpha('#050817', opacity * 0.34);
        ctx.beginPath();
        ctx.ellipse(x, y + gridSize * 0.18, gridSize * 0.22, gridSize * 0.075, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    if (hasStrikeTarget) {
        drawSpiritualWeaponTrail(ctx, {
            weaponType,
            progress,
            motion,
            x,
            baseHoverY,
            gridSize,
            directionX,
            directionY,
            normalX,
            normalY,
            strikeAngle,
            color,
            secondaryColor,
            opacity
        });

        drawSpiritualWeaponWindup(ctx, {
            weaponType,
            motion,
            weaponX,
            weaponY,
            strikeAngle,
            gridSize,
            color,
            secondaryColor,
            opacity
        });
    }

    ctx.save();
    ctx.translate(weaponX, weaponY);
    ctx.rotate(swingAngle);
    ctx.scale(hasStrikeTarget ? motion.scaleX : 1, hasStrikeTarget ? motion.scaleY : 1);

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = gridSize * 0.18;

    const drawHandle = (fromY = gridSize * 0.22, toY = -gridSize * 0.2, width = gridSize * 0.08) => {
        ctx.strokeStyle = colorWithAlpha(color, opacity * 0.84);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(0, fromY);
        ctx.lineTo(0, toY);
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.94);
        ctx.lineWidth = width * 0.42;
        ctx.beginPath();
        ctx.moveTo(0, fromY);
        ctx.lineTo(0, toY);
        ctx.stroke();
    };

    drawHandle(
        weaponType === 'spear' ? gridSize * 0.36 : weaponType === 'sword' ? gridSize * 0.27 : gridSize * 0.24,
        weaponType === 'spear' ? -gridSize * 0.36 : weaponType === 'sword' ? gridSize * 0.04 : -gridSize * 0.2,
        weaponType === 'spear' || weaponType === 'sword' ? gridSize * 0.055 : gridSize * 0.08
    );

    ctx.fillStyle = colorWithAlpha(color, opacity * 0.76);
    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.92);
    ctx.lineWidth = gridSize * 0.028;

    if (weaponType === 'hammer') {
        ctx.beginPath();
        ctx.roundRect(-gridSize * 0.23, -gridSize * 0.36, gridSize * 0.46, gridSize * 0.18, gridSize * 0.035);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = colorWithAlpha(secondaryColor, opacity * 0.72);
        ctx.fillRect(-gridSize * 0.225, -gridSize * 0.335, gridSize * 0.045, gridSize * 0.13);
        ctx.fillRect(gridSize * 0.18, -gridSize * 0.335, gridSize * 0.045, gridSize * 0.13);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.66);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.moveTo(-gridSize * 0.06, -gridSize * 0.31);
        ctx.lineTo(0, -gridSize * 0.24);
        ctx.lineTo(gridSize * 0.06, -gridSize * 0.31);
        ctx.stroke();
    } else if (weaponType === 'sword') {
        ctx.beginPath();
        ctx.moveTo(0, -gridSize * 0.5);
        ctx.lineTo(gridSize * 0.105, -gridSize * 0.05);
        ctx.lineTo(0, gridSize * 0.03);
        ctx.lineTo(-gridSize * 0.105, -gridSize * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.72);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.moveTo(0, -gridSize * 0.45);
        ctx.lineTo(0, -gridSize * 0.02);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-gridSize * 0.19, gridSize * 0.045);
        ctx.lineTo(gridSize * 0.19, gridSize * 0.045);
        ctx.stroke();
    } else if (weaponType === 'spear') {
        ctx.beginPath();
        ctx.moveTo(0, -gridSize * 0.56);
        ctx.lineTo(gridSize * 0.13, -gridSize * 0.36);
        ctx.lineTo(0, -gridSize * 0.25);
        ctx.lineTo(-gridSize * 0.13, -gridSize * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.74);
        ctx.lineWidth = gridSize * 0.016;
        ctx.beginPath();
        ctx.moveTo(0, -gridSize * 0.52);
        ctx.lineTo(0, -gridSize * 0.27);
        ctx.stroke();
    } else if (weaponType === 'axe') {
        ctx.beginPath();
        ctx.moveTo(-gridSize * 0.015, -gridSize * 0.3);
        ctx.quadraticCurveTo(gridSize * 0.29, -gridSize * 0.36, gridSize * 0.25, -gridSize * 0.04);
        ctx.quadraticCurveTo(gridSize * 0.12, -gridSize * 0.14, -gridSize * 0.015, -gridSize * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-gridSize * 0.015, -gridSize * 0.27);
        ctx.lineTo(-gridSize * 0.18, -gridSize * 0.2);
        ctx.lineTo(-gridSize * 0.13, -gridSize * 0.1);
        ctx.lineTo(-gridSize * 0.015, -gridSize * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(0, -gridSize * 0.27, gridSize * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (let i = 0; i < 6; i++) {
            const spikeAngle = (i / 6) * Math.PI * 2;
            drawSpark(ctx, Math.cos(spikeAngle) * gridSize * 0.11, -gridSize * 0.27 + Math.sin(spikeAngle) * gridSize * 0.11, spikeAngle, gridSize * 0.055, secondaryColor, opacity * 0.62, gridSize * 0.012);
        }
    }

    ctx.fillStyle = colorWithAlpha(secondaryColor, opacity * 0.88);
    ctx.beginPath();
    ctx.arc(0, gridSize * 0.25, gridSize * 0.055, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
        const life = loopLife(progress, seededRandom(i + 270.5), 1 + (i % 2));
        const angle = seededRandom(i + 276.1) * Math.PI * 2 + loopPhase(progress);
        const dist = gridSize * (0.16 + seededRandom(i + 282.4) * 0.26);
        const px = weaponX + Math.cos(angle) * dist;
        const py = weaponY + Math.sin(angle) * dist * 0.7;

        const idleAlpha = Math.sin(life * Math.PI);
        drawGlowParticle(ctx, px, py, gridSize * 0.035 * (1 - life * 0.2), color, opacity * idleAlpha * 0.42, secondaryColor);
        if (i % 5 === 0) {
            drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * 0.14 * (1 - life), secondaryColor, opacity * idleAlpha * 0.42, 1);
        }
    }

    if (hasStrikeTarget) {
        drawSpiritualWeaponImpact(ctx, {
            weaponType,
            impactLife: motion.impactLife,
            targetX,
            targetY,
            strikeAngle,
            directionX,
            directionY,
            normalX,
            normalY,
            gridSize,
            color,
            secondaryColor,
            opacity
        });
    }

    ctx.restore();
};
