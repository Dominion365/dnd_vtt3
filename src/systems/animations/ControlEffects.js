import { clamp01, colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

const getFade = (progress, fadeIn = 0.14, fadeOut = 0.24) => {
    if (progress < fadeIn) return progress / fadeIn;
    if (progress > 1 - fadeOut) return Math.max(0, (1 - progress) / fadeOut);
    return 1;
};

const getEffectAlpha = (params, progress, fadeIn = 0.14, fadeOut = 0.24) => (
    params.persistent ? 1 : getFade(progress, fadeIn, fadeOut)
);

const toPixel = (value, gridSize, offset) => value * gridSize + offset;

const drawSoftArea = (ctx, x, y, radius, color, secondaryColor, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
    gradient.addColorStop(0, colorWithAlpha(secondaryColor, alpha * 0.28));
    gradient.addColorStop(0.42, colorWithAlpha(color, alpha * 0.18));
    gradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
};

const drawRuneRing = (ctx, x, y, radius, progress, color, secondaryColor, alpha, gridSize, seedBase = 1) => {
    for (let ring = 0; ring < 3; ring++) {
        const local = clamp01((progress - ring * 0.09) / 0.78);
        if (local <= 0 || local >= 1) continue;
        ctx.strokeStyle = colorWithAlpha(ring === 0 ? secondaryColor : color, alpha * (1 - local) * 0.42);
        ctx.lineWidth = gridSize * (0.045 - ring * 0.009);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.36 + local * 0.74), 0, Math.PI * 2);
        ctx.stroke();
    }

    const glyphs = 18;
    for (let i = 0; i < glyphs; i++) {
        const angle = loopPhase(progress) + (i / glyphs) * Math.PI * 2;
        const wobble = Math.sin(loopPhase(progress, 2) + i) * gridSize * 0.025;
        const px = x + Math.cos(angle) * (radius * 0.68 + wobble);
        const py = y + Math.sin(angle) * (radius * 0.68 + wobble);
        const glyphAlpha = alpha * (0.22 + seededRandom(seedBase + i * 3.2) * 0.42);

        drawGlowParticle(ctx, px, py, gridSize * 0.055, i % 3 === 0 ? secondaryColor : color, glyphAlpha, secondaryColor);
        if (i % 4 === 0) {
            drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * 0.18, secondaryColor, glyphAlpha * 0.72, gridSize * 0.012);
        }
    }
};

export const renderSleepCloud = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const radius = (params.radius || 4) * gridSize;
    const color = params.color || '#c084fc';
    const secondaryColor = params.secondaryColor || '#fdf2f8';
    const alpha = getEffectAlpha(params, progress, 0.18, 0.32);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    drawSoftArea(ctx, x, y, radius, color, secondaryColor, alpha);

    for (let i = 0; i < 76; i++) {
        const seed = i * 8.7 + 30.2;
        const life = loopLife(progress, seededRandom(seed + 2.1), 1 + (i % 2));
        const angle = seededRandom(seed + 4.4) * Math.PI * 2 + Math.sin(loopPhase(progress) + i) * 0.2;
        const dist = radius * Math.sqrt(seededRandom(seed + 6.3)) * (0.2 + life * 0.8);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist - life * gridSize * 0.55;
        const moteAlpha = alpha * Math.sin(life * Math.PI) * (0.22 + seededRandom(seed + 8.8) * 0.42);

        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(seed + 10.4) * 0.07), i % 5 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    for (let i = 0; i < 7; i++) {
        const seed = 120 + i * 13.4;
        const angle = loopPhase(progress, 1 + (i % 2)) + seededRandom(seed) * Math.PI * 2;
        const px = x + Math.cos(angle) * radius * (0.2 + seededRandom(seed + 1.5) * 0.48);
        const py = y + Math.sin(angle) * radius * (0.16 + seededRandom(seed + 2.8) * 0.36);
        const size = gridSize * (0.16 + seededRandom(seed + 3.2) * 0.1);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle + Math.PI / 5);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.62);
        ctx.lineWidth = gridSize * 0.035;
        ctx.beginPath();
        ctx.arc(0, 0, size, Math.PI * 0.28, Math.PI * 1.72);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
};

export const renderHypnoticPattern = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const width = (params.width || 6) * gridSize;
    const height = (params.height || 6) * gridSize;
    const x = toPixel(params.x, gridSize, offsetX) - width / 2;
    const y = toPixel(params.y, gridSize, offsetY) - height / 2;
    const cx = x + width / 2;
    const cy = y + height / 2;
    const alpha = getEffectAlpha(params, progress, 0.12, 0.2);
    const colors = params.colors || ['#ff4fd8', '#67e8f9', '#fff59d', '#a78bfa', '#34d399'];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();

    const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.72);
    wash.addColorStop(0, colorWithAlpha('#ffffff', alpha * 0.14));
    wash.addColorStop(0.45, colorWithAlpha('#a78bfa', alpha * 0.13));
    wash.addColorStop(1, colorWithAlpha('#ff4fd8', 0));
    ctx.fillStyle = wash;
    ctx.fillRect(x, y, width, height);

    for (let lane = 0; lane < 7; lane++) {
        const laneOffset = (lane / 7) * Math.PI * 2;
        ctx.strokeStyle = colorWithAlpha(colors[lane % colors.length], alpha * 0.5);
        ctx.lineWidth = gridSize * 0.035;
        ctx.beginPath();
        for (let step = 0; step <= 72; step++) {
            const t = step / 72;
            const px = x + t * width;
            const wave = Math.sin(t * Math.PI * 5 + loopPhase(progress, 2) + laneOffset);
            const py = cy + wave * height * (0.12 + lane * 0.014) + (lane - 3) * gridSize * 0.31;
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
    }

    for (let i = 0; i < 110; i++) {
        const seed = i * 5.91 + 260.7;
        const local = loopLife(progress, seededRandom(seed + 1.9), 1 + (i % 2));
        const px = x + seededRandom(seed + 4.8) * width;
        const py = y + ((seededRandom(seed + 7.2) + local * 0.12) % 1) * height;
        const pulse = Math.sin(local * Math.PI);
        const color = colors[i % colors.length];

        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 9.6) * 0.055), color, alpha * pulse * 0.55, '#ffffff');
    }

    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha('#ffffff', alpha * 0.44);
    ctx.lineWidth = gridSize * 0.035;
    ctx.strokeRect(x, y, width, height);
    ctx.restore();
};

export const renderHoldPerson = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#facc15';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getEffectAlpha(params, progress, 0.12, 0.22);
    const lock = params.persistent ? 1 : clamp01(progress / 0.38);
    const radius = gridSize * (0.52 + Math.sin(progress * Math.PI * 4) * 0.03);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    drawRuneRing(ctx, x, y, radius * 1.25, progress, color, secondaryColor, alpha, gridSize, 430);

    for (let band = 0; band < 4; band++) {
        const side = band % 2 === 0 ? 1 : -1;
        const bandProgress = params.persistent ? 1 : clamp01((progress - band * 0.06) / 0.34);
        const startAngle = (band / 4) * Math.PI * 2 + loopPhase(progress);
        const currentRadius = gridSize * (1.25 - bandProgress * 0.72);
        const px = x + Math.cos(startAngle) * currentRadius;
        const py = y + Math.sin(startAngle) * currentRadius;
        const ex = x + Math.cos(startAngle + Math.PI * side) * radius * 0.48;
        const ey = y + Math.sin(startAngle + Math.PI * side) * radius * 0.48;

        ctx.strokeStyle = colorWithAlpha(band % 2 ? color : secondaryColor, alpha * (0.25 + lock * 0.58));
        ctx.lineWidth = gridSize * 0.035;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(x, y, ex, ey);
        ctx.stroke();

        for (let i = 0; i < 7; i++) {
            const t = i / 6;
            const mx = px + (ex - px) * t;
            const my = py + (ey - py) * t;
            drawGlowParticle(ctx, mx, my, gridSize * 0.035, color, alpha * (0.18 + lock * 0.42), secondaryColor);
        }
    }

    drawGlowParticle(ctx, x, y, gridSize * 0.42, color, alpha * 0.38, secondaryColor);
    ctx.restore();
};

export const renderMirrorImage = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#93c5fd';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getEffectAlpha(params, progress, 0.12, 0.25);
    const cycle = params.persistent ? progress : clamp01(progress);
    const rotation = cycle * Math.PI * 4;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let copy = 0; copy < 3; copy++) {
        const angle = rotation + copy * Math.PI * 2 / 3;
        const orbit = gridSize * (0.42 + Math.sin(cycle * Math.PI * 4 + copy) * 0.08);
        const px = x + Math.cos(angle) * orbit;
        const py = y + Math.sin(angle) * orbit * 0.72;
        const flicker = params.persistent
            ? 0.48 + (Math.sin(cycle * Math.PI * 8 + copy * 1.7) * 0.5 + 0.5) * 0.28
            : 0.4 + seededRandom(Math.floor(progress * 24) + copy * 11) * 0.45;

        drawGlowParticle(ctx, px, py, gridSize * 0.34, color, alpha * flicker * 0.34, secondaryColor);
        ctx.strokeStyle = colorWithAlpha(copy === 1 ? secondaryColor : color, alpha * flicker * 0.62);
        ctx.lineWidth = gridSize * 0.025;
        ctx.beginPath();
        ctx.ellipse(px, py, gridSize * 0.22, gridSize * 0.35, Math.sin(angle) * 0.2, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 12; i++) {
            const seed = copy * 80 + i * 4.6;
            const life = ((params.persistent ? cycle : progress * 1.4) + seededRandom(seed)) % 1;
            const tx = px + (seededRandom(seed + 1.7) - 0.5) * gridSize * 0.48;
            const ty = py + (life - 0.5) * gridSize * 0.72;
            drawGlowParticle(ctx, tx, ty, gridSize * 0.027, color, alpha * (1 - life) * 0.35, secondaryColor);
        }
    }

    if (params.persistent) {
        ctx.strokeStyle = colorWithAlpha(color, alpha * 0.22);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.ellipse(x, y, gridSize * 0.74, gridSize * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 18; i++) {
            const angle = -rotation + (i / 18) * Math.PI * 2;
            const px = x + Math.cos(angle) * gridSize * 0.58;
            const py = y + Math.sin(angle) * gridSize * 0.38;
            const glow = 0.35 + Math.sin(cycle * Math.PI * 6 + i) * 0.18;
            drawGlowParticle(ctx, px, py, gridSize * 0.035, i % 3 === 0 ? secondaryColor : color, alpha * glow * 0.38, secondaryColor);
        }
    } else {
        drawRuneRing(ctx, x, y, gridSize * 0.72, progress, color, secondaryColor, alpha * 0.75, gridSize, 520);
    }
    ctx.restore();
};

export const renderBlurField = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#7dd3fc';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getEffectAlpha(params, progress, 0.1, 0.24);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let layer = 0; layer < 5; layer++) {
        const jitterX = Math.sin(loopPhase(progress, 4) + layer * 1.7) * gridSize * (0.04 + layer * 0.018);
        const jitterY = Math.cos(loopPhase(progress, 3) + layer * 1.3) * gridSize * (0.025 + layer * 0.012);
        ctx.strokeStyle = colorWithAlpha(layer % 2 ? secondaryColor : color, alpha * (0.16 + layer * 0.055));
        ctx.lineWidth = gridSize * (0.018 + layer * 0.006);
        ctx.beginPath();
        ctx.ellipse(x + jitterX, y + jitterY, gridSize * (0.34 + layer * 0.06), gridSize * (0.46 + layer * 0.04), loopPhase(progress), 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 52; i++) {
        const seed = i * 6.8 + 640.2;
        const angle = seededRandom(seed) * Math.PI * 2;
        const lane = gridSize * (0.34 + seededRandom(seed + 2.2) * 0.48);
        const shimmer = Math.sin(loopPhase(progress, 3) + i) * 0.5 + 0.5;
        const px = x + Math.cos(angle) * lane + Math.sin(loopPhase(progress, 4) + i) * gridSize * 0.07;
        const py = y + Math.sin(angle) * lane * 0.82;
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + shimmer * 0.032), color, alpha * shimmer * 0.38, secondaryColor);
    }

    ctx.restore();
};

export const renderHasteSurge = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#f59e0b';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getEffectAlpha(params, progress, 0.08, 0.2);
    const forwardAngle = params.angle ?? -0.35;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let ring = 0; ring < 4; ring++) {
        const local = clamp01((progress - ring * 0.08) / 0.6);
        if (local <= 0 || local >= 1) continue;
        ctx.strokeStyle = colorWithAlpha(ring === 0 ? secondaryColor : color, alpha * (1 - local) * 0.52);
        ctx.lineWidth = gridSize * (0.05 - ring * 0.008);
        ctx.beginPath();
        ctx.ellipse(x, y, gridSize * (0.34 + local * 0.74), gridSize * (0.24 + local * 0.48), forwardAngle, 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 58; i++) {
        const seed = i * 9.3 + 710.4;
        const lane = (seededRandom(seed) - 0.5) * gridSize * 1.2;
        const travel = loopLife(progress, seededRandom(seed + 2.1), 2);
        const behind = gridSize * (1.1 - travel * 2.4);
        const px = x - Math.cos(forwardAngle) * behind + Math.cos(forwardAngle + Math.PI / 2) * lane;
        const py = y - Math.sin(forwardAngle) * behind + Math.sin(forwardAngle + Math.PI / 2) * lane * 0.55;
        const streakAlpha = alpha * (1 - travel) * (0.28 + seededRandom(seed + 4.2) * 0.44);
        drawSpark(ctx, px, py, forwardAngle, gridSize * (0.22 + seededRandom(seed + 5.8) * 0.32), i % 3 === 0 ? secondaryColor : color, streakAlpha, gridSize * 0.014);
        drawGlowParticle(ctx, px, py, gridSize * 0.03, color, streakAlpha * 0.7, secondaryColor);
    }

    drawGlowParticle(ctx, x, y, gridSize * 0.42, color, alpha * 0.32, secondaryColor);
    ctx.restore();
};

export const renderSlowField = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const radius = (params.radius || 4) * gridSize;
    const color = params.color || '#a78bfa';
    const secondaryColor = params.secondaryColor || '#fbbf24';
    const alpha = getEffectAlpha(params, progress, 0.15, 0.3);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawSoftArea(ctx, x, y, radius, color, secondaryColor, alpha * 0.9);

    for (let ring = 0; ring < 5; ring++) {
        const local = params.persistent
            ? loopLife(progress, ring * 0.17)
            : clamp01((progress - ring * 0.06) / 0.88);
        const tick = Math.floor(local * 12) / 12;
        const ringAlpha = params.persistent
            ? 0.2 + Math.sin(loopPhase(progress) + ring) * 0.04
            : (1 - local * 0.55) * 0.28;
        ctx.strokeStyle = colorWithAlpha(ring % 2 ? secondaryColor : color, alpha * ringAlpha);
        ctx.lineWidth = gridSize * 0.025;
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.18 + ring * 0.16), tick * Math.PI * 2, tick * Math.PI * 2 + Math.PI * 1.1);
        ctx.stroke();
    }

    for (let i = 0; i < 86; i++) {
        const seed = i * 4.7 + 820.6;
        const stepped = Math.floor(loopLife(progress, seededRandom(seed), 1) * 9) / 9;
        const angle = seededRandom(seed + 2.8) * Math.PI * 2 + stepped * 0.42;
        const dist = radius * Math.sqrt(seededRandom(seed + 4.1)) * 0.92;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist * 0.78;
        const moteAlpha = alpha * (0.18 + seededRandom(seed + 5.5) * 0.36);
        drawGlowParticle(ctx, px, py, gridSize * (0.02 + seededRandom(seed + 6.9) * 0.04), i % 5 === 0 ? secondaryColor : color, moteAlpha, '#ffffff');
    }

    ctx.restore();
};

export const renderCounterspell = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const sx = toPixel(params.fromX, gridSize, offsetX);
    const sy = toPixel(params.fromY, gridSize, offsetY);
    const tx = toPixel(params.toX, gridSize, offsetX);
    const ty = toPixel(params.toY, gridSize, offsetY);
    const color = params.color || '#60a5fa';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getFade(progress, 0.06, 0.18);
    const angle = Math.atan2(ty - sy, tx - sx);
    const intercept = clamp01(progress / 0.48);
    const ix = sx + (tx - sx) * (0.42 + intercept * 0.18);
    const iy = sy + (ty - sy) * (0.42 + intercept * 0.18);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < 42; i++) {
        const seed = i * 6.1 + 920.1;
        const t = clamp01(intercept - seededRandom(seed) * 0.35);
        const side = (seededRandom(seed + 2.5) - 0.5) * gridSize * 0.58 * (1 - t);
        const px = sx + (ix - sx) * t + Math.cos(angle + Math.PI / 2) * side;
        const py = sy + (iy - sy) * t + Math.sin(angle + Math.PI / 2) * side;
        const moteAlpha = alpha * (0.2 + t * 0.62);
        drawGlowParticle(ctx, px, py, gridSize * (0.03 + seededRandom(seed + 5.1) * 0.05), color, moteAlpha, secondaryColor);
    }

    const collapse = clamp01((progress - 0.44) / 0.36);
    drawRuneRing(ctx, ix, iy, gridSize * (0.4 + collapse * 0.45), progress, color, secondaryColor, alpha, gridSize, 970);

    if (collapse > 0) {
        drawParticleBurst(ctx, {
            x: ix,
            y: iy,
            progress: collapse,
            count: 54,
            radius: gridSize * 1.25,
            color,
            secondaryColor,
            seed: 990,
            size: gridSize * 0.035,
            stretch: 0.72,
            alpha: alpha * 0.95
        });
    }

    ctx.restore();
};

export const renderDispelMagic = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getEffectAlpha(params, progress, 0.1, 0.22);
    const unravel = clamp01(progress / 0.82);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    drawRuneRing(ctx, x, y, gridSize * (0.75 + unravel * 0.22), progress, color, secondaryColor, alpha, gridSize, 1040);

    for (let strand = 0; strand < 28; strand++) {
        const seed = strand * 7.4 + 1080.8;
        const angle = seededRandom(seed) * Math.PI * 2 + unravel * 1.8;
        const startR = gridSize * (0.2 + seededRandom(seed + 2.2) * 0.4);
        const endR = gridSize * (0.95 + seededRandom(seed + 3.6) * 0.62);
        const t = clamp01(unravel - seededRandom(seed + 5.1) * 0.28);
        const sx = x + Math.cos(angle) * startR;
        const sy = y + Math.sin(angle) * startR;
        const ex = x + Math.cos(angle + Math.sin(progress * 8 + strand) * 0.18) * endR * t;
        const ey = y + Math.sin(angle + Math.sin(progress * 8 + strand) * 0.18) * endR * t;
        const strandAlpha = alpha * (1 - t * 0.35) * (0.24 + seededRandom(seed + 6.7) * 0.38);

        ctx.strokeStyle = colorWithAlpha(strand % 3 === 0 ? secondaryColor : color, strandAlpha);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + ex) / 2 + Math.sin(strand) * gridSize * 0.16, (sy + ey) / 2, ex, ey);
        ctx.stroke();

        drawGlowParticle(ctx, ex, ey, gridSize * 0.035, color, strandAlpha, secondaryColor);
    }

    if (progress > 0.62) {
        drawParticleBurst(ctx, {
            x,
            y,
            progress: (progress - 0.62) / 0.38,
            count: 40,
            radius: gridSize * 1.4,
            color,
            secondaryColor,
            seed: 1120,
            size: gridSize * 0.032,
            alpha: alpha
        });
    }

    ctx.restore();
};

export const renderCloudkill = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const radius = (params.radius || 4) * gridSize;
    const color = params.color || '#84cc16';
    const secondaryColor = params.secondaryColor || '#14532d';
    const alpha = getEffectAlpha(params, progress, 0.18, 0.28);

    ctx.save();

    for (let i = 0; i < 22; i++) {
        const seed = i * 11.2 + 1180.3;
        const angle = loopPhase(progress, 1 + (i % 2)) + seededRandom(seed + 1.8) * Math.PI * 2;
        const dist = radius * Math.sqrt(seededRandom(seed + 3.2)) * 0.82;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist * 0.72;
        const puffRadius = radius * (0.16 + seededRandom(seed + 5.1) * 0.22) * (0.82 + Math.sin(loopPhase(progress) + i) * 0.1);
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, puffRadius);
        gradient.addColorStop(0, colorWithAlpha(color, alpha * 0.34));
        gradient.addColorStop(0.54, colorWithAlpha(secondaryColor, alpha * 0.24));
        gradient.addColorStop(1, colorWithAlpha(secondaryColor, 0));
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(px, py, puffRadius, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 82; i++) {
        const seed = i * 5.6 + 1240.6;
        const life = loopLife(progress, seededRandom(seed + 1.7), 1 + (i % 2));
        const angle = seededRandom(seed + 3.9) * Math.PI * 2 + loopPhase(progress);
        const dist = radius * Math.sqrt(seededRandom(seed + 5.3)) * (0.18 + life * 0.78);
        const px = x + Math.cos(angle) * dist + life * gridSize * 0.28;
        const py = y + Math.sin(angle) * dist * 0.78;
        const moteAlpha = alpha * Math.sin(life * Math.PI) * (0.18 + seededRandom(seed + 7.8) * 0.32);
        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 9.4) * 0.055), i % 4 === 0 ? '#d9f99d' : color, moteAlpha, '#ecfccb');
    }

    ctx.strokeStyle = colorWithAlpha('#d9f99d', alpha * 0.32);
    ctx.lineWidth = gridSize * 0.035;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};

export const renderBanishment = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#a78bfa';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const alpha = getEffectAlpha(params, progress, 0.08, 0.2);
    const open = Math.sin(clamp01(progress) * Math.PI);
    const tearScale = clamp01(progress / 0.34) * clamp01((1 - progress) / 0.16);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const ringRadius = gridSize * (0.35 + open * 0.74);
    ctx.strokeStyle = colorWithAlpha(color, alpha * (0.5 + open * 0.2));
    ctx.lineWidth = gridSize * 0.05;
    ctx.beginPath();
    ctx.ellipse(x, y, ringRadius, ringRadius * 0.7, progress * Math.PI * 0.75, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.45);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.ellipse(x, y, ringRadius * 0.58, ringRadius * 0.34, -progress * Math.PI, 0, Math.PI * 2);
    ctx.stroke();

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, gridSize * 0.9);
    gradient.addColorStop(0, colorWithAlpha(secondaryColor, alpha * 0.22 * tearScale));
    gradient.addColorStop(0.36, colorWithAlpha(color, alpha * 0.18 * tearScale));
    gradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(x, y, gridSize * 0.54 * tearScale, gridSize * 0.28 * tearScale, progress * Math.PI * 1.8, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 58; i++) {
        const seed = i * 8.9 + 1320.4;
        const life = clamp01((progress - seededRandom(seed) * 0.32) / 0.68);
        if (life <= 0 || life >= 1) continue;
        const startDist = gridSize * (0.52 + seededRandom(seed + 1.7) * 1.15);
        const spiral = seededRandom(seed + 3.1) * Math.PI * 2 + life * Math.PI * (1.2 + seededRandom(seed + 4.8) * 1.8);
        const dist = startDist * (1 - life * 0.88);
        const px = x + Math.cos(spiral) * dist;
        const py = y + Math.sin(spiral) * dist * 0.72;
        const moteAlpha = alpha * Math.sin(life * Math.PI) * (0.32 + seededRandom(seed + 6.2) * 0.42);
        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 7.9) * 0.045), i % 4 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    if (progress > 0.38 && progress < 0.82) {
        const vanish = clamp01((progress - 0.38) / 0.44);
        const silhouetteAlpha = alpha * (1 - vanish) * 0.34;
        ctx.strokeStyle = colorWithAlpha(secondaryColor, silhouetteAlpha);
        ctx.lineWidth = gridSize * 0.03;
        ctx.beginPath();
        ctx.arc(x, y - gridSize * 0.2, gridSize * 0.22 * (1 - vanish * 0.3), 0, Math.PI * 2);
        ctx.moveTo(x, y + gridSize * 0.04);
        ctx.lineTo(x, y + gridSize * 0.48 * (1 - vanish));
        ctx.moveTo(x - gridSize * 0.28, y + gridSize * 0.08);
        ctx.lineTo(x + gridSize * 0.28, y + gridSize * 0.08);
        ctx.stroke();
    }

    if (progress > 0.72) {
        drawParticleBurst(ctx, {
            x,
            y,
            progress: (progress - 0.72) / 0.28,
            count: 28,
            radius: gridSize * 0.9,
            color,
            secondaryColor,
            seed: 1390,
            size: gridSize * 0.035,
            alpha: alpha * 0.82
        });
    }

    ctx.restore();
};

export const renderFearCone = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = toPixel(params.fromX, gridSize, offsetX);
    const startY = toPixel(params.fromY, gridSize, offsetY);
    const targetX = toPixel(params.toX, gridSize, offsetX);
    const targetY = toPixel(params.toY, gridSize, offsetY);
    const color = params.color || '#7c2d92';
    const secondaryColor = params.secondaryColor || '#f0abfc';
    const length = (params.length || params.size || 6) * gridSize;
    const angle = Math.atan2(targetY - startY, targetX - startX);
    const spread = Math.PI / 3;
    const alpha = getEffectAlpha(params, progress, 0.1, 0.2);
    const reach = length * clamp01(progress / 0.45);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.fillStyle = colorWithAlpha(color, alpha * 0.08);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.arc(startX, startY, reach, angle - spread / 2, angle + spread / 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.28);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.arc(startX, startY, reach, angle - spread / 2, angle + spread / 2);
    ctx.closePath();
    ctx.stroke();

    for (let i = 0; i < 72; i++) {
        const seed = i * 7.1 + 1460.2;
        const lane = seededRandom(seed + 2.5) - 0.5;
        const life = (progress * (0.85 + seededRandom(seed) * 0.36) + seededRandom(seed + 1.2)) % 1;
        const localAngle = angle + lane * spread * (0.18 + life * 0.78);
        const dist = length * life * (0.2 + seededRandom(seed + 3.7) * 0.78);
        const px = startX + Math.cos(localAngle) * dist;
        const py = startY + Math.sin(localAngle) * dist;
        const inCone = dist <= reach + gridSize * 0.35;
        if (!inCone) continue;
        const moteAlpha = alpha * Math.sin(life * Math.PI) * (0.24 + seededRandom(seed + 5.8) * 0.46);
        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 7.1) * 0.052), i % 5 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    for (let i = 0; i < 5; i++) {
        const seed = i * 21.4 + 1540.8;
        const life = clamp01((progress - i * 0.08) / 0.72);
        if (life <= 0 || life >= 1) continue;
        const localAngle = angle + (seededRandom(seed) - 0.5) * spread * 0.76;
        const dist = length * (0.24 + life * 0.68);
        if (dist > reach + gridSize * 0.2) continue;
        const fx = startX + Math.cos(localAngle) * dist;
        const fy = startY + Math.sin(localAngle) * dist;
        const faceAlpha = alpha * Math.sin(life * Math.PI) * 0.46;
        const faceSize = gridSize * (0.17 + seededRandom(seed + 1.8) * 0.08);

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(localAngle + Math.PI / 2);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, faceAlpha);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.ellipse(0, 0, faceSize * 0.78, faceSize, 0, 0, Math.PI * 2);
        ctx.stroke();
        drawGlowParticle(ctx, -faceSize * 0.28, -faceSize * 0.14, faceSize * 0.12, secondaryColor, faceAlpha, secondaryColor);
        drawGlowParticle(ctx, faceSize * 0.28, -faceSize * 0.14, faceSize * 0.12, secondaryColor, faceAlpha, secondaryColor);
        drawSpark(ctx, 0, faceSize * 0.22, Math.PI / 2, faceSize * 0.42, color, faceAlpha, gridSize * 0.018);
        ctx.restore();
    }

    ctx.restore();
};

export const renderPowerWordKill = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#dc2626';
    const secondaryColor = params.secondaryColor || '#fef2f2';
    const alpha = getEffectAlpha(params, progress, 0.08, 0.18);
    const strike = clamp01((progress - 0.14) / 0.28);
    const collapse = clamp01((progress - 0.42) / 0.46);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let ring = 0; ring < 3; ring++) {
        const local = clamp01((progress - ring * 0.08) / 0.58);
        if (local <= 0 || local >= 1) continue;
        ctx.strokeStyle = colorWithAlpha(ring === 0 ? secondaryColor : color, alpha * (1 - local) * 0.58);
        ctx.lineWidth = gridSize * (0.06 - ring * 0.012);
        ctx.beginPath();
        ctx.arc(x, y, gridSize * (0.18 + local * 0.92), 0, Math.PI * 2);
        ctx.stroke();
    }

    const slashAlpha = alpha * Math.sin(strike * Math.PI) * 0.9;
    if (strike > 0 && strike < 1) {
        ctx.strokeStyle = colorWithAlpha(secondaryColor, slashAlpha);
        ctx.lineWidth = gridSize * 0.07;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - gridSize * 0.46, y - gridSize * 0.34);
        ctx.lineTo(x + gridSize * 0.46, y + gridSize * 0.34);
        ctx.moveTo(x + gridSize * 0.36, y - gridSize * 0.42);
        ctx.lineTo(x - gridSize * 0.36, y + gridSize * 0.42);
        ctx.stroke();
    }

    for (let i = 0; i < 84; i++) {
        const seed = i * 7.4 + 2730.6;
        const angle = seededRandom(seed) * Math.PI * 2;
        const start = gridSize * (0.22 + seededRandom(seed + 1.7) * 0.82);
        const dist = start * (1 - collapse * (0.74 + seededRandom(seed + 3.2) * 0.2));
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist * 0.78;
        const moteAlpha = alpha * (collapse > 0 ? Math.sin(collapse * Math.PI) : Math.sin(progress * Math.PI)) * (0.18 + seededRandom(seed + 4.9) * 0.48);
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(seed + 6.1) * 0.05), i % 5 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    if (collapse > 0.25) {
        ctx.fillStyle = colorWithAlpha('#050000', alpha * collapse * 0.42);
        ctx.beginPath();
        ctx.arc(x, y, gridSize * (0.32 + collapse * 0.18), 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderTimeStop = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const radius = (params.radius || 3) * gridSize;
    const alpha = getEffectAlpha(params, progress, 0.14, 0.22);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let ring = 0; ring < 4; ring++) {
        const ringRadius = radius * (0.28 + ring * 0.18 + Math.sin(progress * Math.PI * 2 + ring) * 0.018);
        ctx.strokeStyle = colorWithAlpha(ring % 2 === 0 ? secondaryColor : color, alpha * (0.34 - ring * 0.045));
        ctx.lineWidth = gridSize * (0.035 - ring * 0.004);
        ctx.beginPath();
        ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 - loopPhase(progress);
        const inner = radius * 0.18;
        const outer = radius * 0.92;
        drawSpark(ctx, x + Math.cos(angle) * inner, y + Math.sin(angle) * inner, angle, outer - inner, i % 3 === 0 ? secondaryColor : color, alpha * 0.18, gridSize * 0.01);
    }

    for (let i = 0; i < 88; i++) {
        const seed = i * 6.2 + 2820.3;
        const lane = seededRandom(seed) * Math.PI * 2;
        const dist = radius * Math.sqrt(seededRandom(seed + 2.1)) * 0.9;
        const stalled = Math.round((progress + seededRandom(seed + 4.4)) * 18) / 18;
        const jitter = Math.sin(stalled * Math.PI * 2 + i) * gridSize * 0.03;
        const px = x + Math.cos(lane) * (dist + jitter);
        const py = y + Math.sin(lane) * (dist * 0.82 + jitter);
        const moteAlpha = alpha * (0.18 + seededRandom(seed + 6.8) * 0.34);
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(seed + 8.2) * 0.043), i % 6 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    ctx.restore();
};

export const renderConfusionField = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = toPixel(params.x, gridSize, offsetX);
    const y = toPixel(params.y, gridSize, offsetY);
    const radius = (params.radius || 2) * gridSize;
    const color = params.color || '#f472b6';
    const secondaryColor = params.secondaryColor || '#fef3c7';
    const alpha = getEffectAlpha(params, progress, 0.12, 0.24);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const wash = ctx.createRadialGradient(x, y, 0, x, y, radius);
    wash.addColorStop(0, colorWithAlpha(secondaryColor, alpha * 0.12));
    wash.addColorStop(0.58, colorWithAlpha(color, alpha * 0.1));
    wash.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 7; i++) {
        const seed = i * 19.1 + 2910.7;
        const angle = loopPhase(progress, 1 + (i % 2)) + seededRandom(seed + 1.3) * Math.PI * 2;
        const dist = radius * (0.24 + seededRandom(seed + 2.9) * 0.62);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist * 0.78;
        const markAlpha = alpha * (0.26 + seededRandom(seed + 4.2) * 0.34);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle + Math.sin(loopPhase(progress, 2) + i) * 0.7);
        ctx.strokeStyle = colorWithAlpha(i % 2 === 0 ? secondaryColor : color, markAlpha);
        ctx.lineWidth = gridSize * 0.028;
        ctx.beginPath();
        ctx.arc(0, 0, gridSize * 0.13, -Math.PI * 0.25, Math.PI * 1.25);
        ctx.stroke();
        drawSpark(ctx, gridSize * 0.14, 0, 0, gridSize * 0.12, secondaryColor, markAlpha, gridSize * 0.012);
        ctx.restore();
    }

    for (let i = 0; i < 72; i++) {
        const seed = i * 5.8 + 3000.2;
        const life = loopLife(progress, seededRandom(seed + 1.1), 1 + (i % 2));
        const angle = seededRandom(seed + 2.8) * Math.PI * 2 + Math.sin(life * Math.PI * 2) * 0.45;
        const dist = radius * Math.sqrt(seededRandom(seed + 4.6)) * (0.15 + life * 0.85);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist * 0.82;
        const moteAlpha = alpha * Math.sin(life * Math.PI) * (0.18 + seededRandom(seed + 6.2) * 0.42);
        drawGlowParticle(ctx, px, py, gridSize * (0.02 + seededRandom(seed + 7.9) * 0.052), i % 4 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.28);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};
