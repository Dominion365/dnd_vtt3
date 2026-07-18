import { clamp01, colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, seededRandom } from './ParticleUtils.js';
import { renderLowLevelSpellEffect } from './LowLevelSpellEffects.js';

const TAU = Math.PI * 2;
const toPixel = (value, gridSize, offset) => value * gridSize + offset;
const cyclePhase = (progress, turns = 1) => progress * TAU * turns;
const cycleLife = (progress, offset, cycles = 1) => (progress * cycles + offset) % 1;

const getAlpha = (params, progress) => {
    if (params.persistent) return 1;
    if (progress < 0.14) return progress / 0.14;
    if (progress > 0.78) return Math.max(0, (1 - progress) / 0.22);
    return 1;
};

const stringSeed = (value = 'spell') => {
    let seed = 17;
    for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) % 100003;
    return seed;
};

const getGeometry = (params, gridSize, offsetX, offsetY) => {
    const x = toPixel(params.x ?? params.toX ?? params.fromX ?? 0, gridSize, offsetX);
    const y = toPixel(params.y ?? params.toY ?? params.fromY ?? 0, gridSize, offsetY);
    const radiusCells = Math.max(0.55, params.displayRadius || params.radius || params.size || 1.5);
    return {
        x,
        y,
        radius: radiusCells * gridSize,
        seed: params.seed || stringSeed(`${params.spellName || ''}:${params.variant || ''}:${params.style || ''}`)
    };
};

const drawSoftField = (ctx, x, y, radius, color, secondaryColor, alpha, darkCore = false) => {
    const gradient = ctx.createRadialGradient(x, y, radius * 0.04, x, y, radius);
    gradient.addColorStop(0, colorWithAlpha(darkCore ? '#030407' : secondaryColor, alpha * (darkCore ? 0.76 : 0.22)));
    gradient.addColorStop(0.42, colorWithAlpha(color, alpha * (darkCore ? 0.32 : 0.15)));
    gradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
};

const drawSegmentedRing = (ctx, x, y, radius, rotation, color, alpha, segments = 12, width = 2) => {
    ctx.strokeStyle = colorWithAlpha(color, alpha);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (let i = 0; i < segments; i++) {
        const start = rotation + (i / segments) * TAU;
        ctx.beginPath();
        ctx.arc(x, y, radius, start, start + TAU / segments * 0.58);
        ctx.stroke();
    }
};

const drawOrbitMotes = (ctx, {
    x,
    y,
    radius,
    progress,
    color,
    secondaryColor,
    alpha,
    seed,
    count = 28,
    inward = false,
    gridSize
}) => {
    for (let i = 0; i < count; i++) {
        const random = seededRandom(seed + i * 6.13);
        const life = cycleLife(progress, seededRandom(seed + i * 9.41), 1 + (i % 2));
        const angle = seededRandom(seed + i * 3.77) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const base = radius * (0.18 + seededRandom(seed + i * 2.31) * 0.78);
        const distance = inward ? base * (1 - life * 0.78) : base;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        const moteAlpha = alpha * Math.sin(life * Math.PI) * (0.32 + random * 0.46);
        drawGlowParticle(
            ctx,
            px,
            py,
            gridSize * (0.035 + seededRandom(seed + i * 11.7) * 0.055),
            i % 4 === 0 ? secondaryColor : color,
            moteAlpha,
            secondaryColor
        );
    }
};

const drawCastLink = (ctx, params, progress, gridSize, offsetX, offsetY, color, secondaryColor, alpha) => {
    if (params.placement === 'caster' || params.placement === 'area' || params.placement === 'line') return;
    if (params.fromX == null || params.toX == null) return;

    const sx = toPixel(params.fromX, gridSize, offsetX);
    const sy = toPixel(params.fromY, gridSize, offsetY);
    const ex = toPixel(params.toX, gridSize, offsetX);
    const ey = toPixel(params.toY, gridSize, offsetY);
    const travel = params.persistent ? 1 : clamp01(progress / 0.58);
    const dx = ex - sx;
    const dy = ey - sy;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;

    ctx.strokeStyle = colorWithAlpha(color, alpha * 0.16);
    ctx.lineWidth = gridSize * 0.035;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) / 2 + nx * gridSize * 0.3, (sy + ey) / 2 + ny * gridSize * 0.3, sx + dx * travel, sy + dy * travel);
    ctx.stroke();

    for (let i = 0; i < 14; i++) {
        const lag = i / 18;
        const local = clamp01(travel - lag);
        const bend = Math.sin(local * Math.PI) * gridSize * 0.3;
        const px = sx + dx * local + nx * bend;
        const py = sy + dy * local + ny * bend;
        drawGlowParticle(ctx, px, py, gridSize * 0.055, i % 3 ? color : secondaryColor, alpha * (1 - lag) * 0.5, secondaryColor);
    }
};

const renderWard = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#60a5fa';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const reveal = params.persistent ? 1 : clamp01(progress / 0.34);
    const wardRadius = radius * (0.48 + reveal * 0.48);

    drawSoftField(ctx, x, y, wardRadius * 1.18, color, secondaryColor, alpha);
    drawSegmentedRing(ctx, x, y, wardRadius, cyclePhase(progress), secondaryColor, alpha * 0.72, 10, gridSize * 0.034);
    drawSegmentedRing(ctx, x, y, wardRadius * 0.72, cyclePhase(progress, -2), color, alpha * 0.52, 8, gridSize * 0.026);

    const points = params.style === 'frost' ? 12 : 8;
    for (let i = 0; i < points; i++) {
        const angle = (i / points) * TAU + cyclePhase(progress);
        const inner = wardRadius * 0.72;
        const outer = wardRadius * (params.style === 'frost' ? 1.18 : 0.9);
        drawSpark(ctx, x + Math.cos(angle) * inner, y + Math.sin(angle) * inner, angle, outer - inner, i % 3 ? color : secondaryColor, alpha * 0.62, gridSize * 0.026);
    }

    drawOrbitMotes(ctx, { x, y, radius: wardRadius, progress, color, secondaryColor, alpha, seed, count: 24, gridSize });
};

const renderDivination = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const scan = cycleLife(progress, 0, 2);

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);
    drawSegmentedRing(ctx, x, y, radius * 0.78, cyclePhase(progress, -1), color, alpha * 0.55, 16, gridSize * 0.025);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(cyclePhase(progress));
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.72);
    ctx.lineWidth = gridSize * 0.038;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.52, radius * 0.25, 0, 0, TAU);
    ctx.stroke();
    drawGlowParticle(ctx, 0, 0, gridSize * (0.12 + Math.sin(progress * TAU * 2) * 0.025), color, alpha * 0.86, secondaryColor);
    ctx.restore();

    const scanAngle = cyclePhase(progress);
    ctx.fillStyle = colorWithAlpha(color, alpha * 0.1 * Math.sin(scan * Math.PI));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius * 0.94, scanAngle - 0.36, scanAngle + 0.36);
    ctx.closePath();
    ctx.fill();
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 20, inward: true, gridSize });
};

const renderEnchantment = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#f472b6';
    const secondaryColor = params.secondaryColor || '#fef3c7';
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);

    for (let arm = 0; arm < 5; arm++) {
        ctx.strokeStyle = colorWithAlpha(arm % 2 ? color : secondaryColor, alpha * 0.42);
        ctx.lineWidth = gridSize * 0.028;
        ctx.beginPath();
        for (let step = 0; step <= 20; step++) {
            const t = step / 20;
            const angle = arm / 5 * TAU + cyclePhase(progress) + t * Math.PI * 1.4;
            const distance = radius * (0.9 - t * 0.72);
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
    }

    for (let i = 0; i < 9; i++) {
        const angle = i / 9 * TAU - cyclePhase(progress);
        const px = x + Math.cos(angle) * radius * 0.64;
        const py = y + Math.sin(angle) * radius * 0.64;
        ctx.strokeStyle = colorWithAlpha(i % 2 ? color : secondaryColor, alpha * 0.5);
        ctx.lineWidth = gridSize * 0.02;
        ctx.beginPath();
        ctx.arc(px, py, gridSize * 0.08, 0, TAU);
        ctx.stroke();
        drawSpark(ctx, px, py, angle + Math.PI, gridSize * 0.22, secondaryColor, alpha * 0.42, gridSize * 0.018);
    }
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 22, inward: true, gridSize });
};

const renderIllusion = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#a78bfa';
    const secondaryColor = params.secondaryColor || '#e0f2fe';
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.75);

    for (let echo = 0; echo < 4; echo++) {
        const angle = cyclePhase(progress, echo % 2 ? -1 : 1) + echo / 4 * TAU;
        const offset = radius * (0.18 + echo * 0.08);
        const ex = x + Math.cos(angle) * offset;
        const ey = y + Math.sin(angle) * offset;
        ctx.strokeStyle = colorWithAlpha(echo % 2 ? color : secondaryColor, alpha * (0.42 - echo * 0.055));
        ctx.lineWidth = gridSize * 0.028;
        ctx.beginPath();
        ctx.arc(ex, ey, radius * (0.42 + echo * 0.04), 0, TAU);
        ctx.stroke();
    }

    for (let i = 0; i < 28; i++) {
        const angle = seededRandom(seed + i * 4.9) * TAU;
        const shimmer = Math.sin(cyclePhase(progress, 2) + i * 1.7);
        const distance = radius * (0.25 + seededRandom(seed + i * 8.1) * 0.68);
        const px = x + Math.cos(angle) * distance + shimmer * gridSize * 0.08;
        const py = y + Math.sin(angle) * distance;
        drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * (0.08 + seededRandom(seed + i * 2.3) * 0.18), i % 3 ? color : secondaryColor, alpha * (0.22 + Math.abs(shimmer) * 0.35), gridSize * 0.018);
    }
};

const renderCurse = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#7c3aed';
    const secondaryColor = params.secondaryColor || '#ef4444';
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha, true);

    for (let barb = 0; barb < 14; barb++) {
        const angle = barb / 14 * TAU + Math.sin(progress * TAU + barb) * 0.12;
        const pull = 0.42 + 0.18 * Math.sin(progress * TAU * 2 + barb);
        const outer = radius * 0.88;
        const inner = radius * pull;
        ctx.strokeStyle = colorWithAlpha(barb % 3 ? color : secondaryColor, alpha * 0.54);
        ctx.lineWidth = gridSize * 0.025;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
        ctx.quadraticCurveTo(
            x + Math.cos(angle + 0.38) * radius * 0.65,
            y + Math.sin(angle + 0.38) * radius * 0.65,
            x + Math.cos(angle) * inner,
            y + Math.sin(angle) * inner
        );
        ctx.stroke();
    }
    drawSegmentedRing(ctx, x, y, radius * 0.47, cyclePhase(progress, -2), secondaryColor, alpha * 0.4, 7, gridSize * 0.03);
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 28, inward: true, gridSize });
};

const renderWeather = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#94a3b8';
    const secondaryColor = params.secondaryColor || '#e2e8f0';
    const style = params.style || 'mist';

    if (style === 'mist' || style === 'storm') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        const cloudGradient = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
        cloudGradient.addColorStop(0, colorWithAlpha(style === 'storm' ? '#020617' : secondaryColor, alpha * (style === 'storm' ? 0.38 : 0.46)));
        cloudGradient.addColorStop(0.66, colorWithAlpha(style === 'storm' ? '#0f172a' : color, alpha * (style === 'storm' ? 0.25 : 0.32)));
        cloudGradient.addColorStop(1, colorWithAlpha(color, 0));
        ctx.fillStyle = cloudGradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fill();

        if (style === 'mist') {
            for (let cloud = 0; cloud < 13; cloud++) {
                const angle = seededRandom(seed + cloud * 4.2) * TAU + cyclePhase(progress);
                const distance = radius * seededRandom(seed + cloud * 7.8) * 0.72;
                const drift = Math.sin(progress * TAU + cloud) * gridSize * 0.22;
                const px = x + Math.cos(angle) * distance + drift;
                const py = y + Math.sin(angle) * distance;
                drawGlowParticle(
                    ctx,
                    px,
                    py,
                    gridSize * (0.45 + seededRandom(seed + cloud * 11.3) * 0.65),
                    color,
                    alpha * (0.12 + seededRandom(seed + cloud * 2.6) * 0.13),
                    secondaryColor
                );
            }
        }
        ctx.restore();
    }

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha, style === 'storm');

    const particleRadius = Math.min(radius, gridSize * 12);
    const count = style === 'storm' ? 52 : 42;
    for (let i = 0; i < count; i++) {
        const random = seededRandom(seed + i * 5.37);
        const life = cycleLife(progress, seededRandom(seed + i * 8.11), 1 + (i % 2));
        const angle = seededRandom(seed + i * 2.93) * TAU;
        const distance = particleRadius * Math.sqrt(seededRandom(seed + i * 11.7));
        const drift = (life - 0.5) * gridSize * (style === 'mist' ? 1.4 : 0.55);
        const px = x + Math.cos(angle) * distance + drift;
        const py = y + Math.sin(angle) * distance + (style === 'storm' ? life * gridSize * 0.45 : Math.sin(cyclePhase(progress) + i) * gridSize * 0.1);
        const particleAlpha = alpha * Math.sin(life * Math.PI) * (0.22 + random * 0.48);

        if (style === 'storm') {
            drawSpark(ctx, px, py, Math.PI * 0.7, gridSize * (0.18 + random * 0.34), i % 7 === 0 ? '#ffffff' : color, particleAlpha, gridSize * 0.02);
        } else if (style === 'fire') {
            drawGlowParticle(ctx, px, py, gridSize * (0.04 + random * 0.07), i % 3 ? color : secondaryColor, particleAlpha, '#fff7c2');
            if (i % 6 === 0) drawSpark(ctx, px, py, -Math.PI / 2, gridSize * 0.2, secondaryColor, particleAlpha, gridSize * 0.018);
        } else if (style === 'frost') {
            drawSpark(ctx, px, py, angle, gridSize * (0.12 + random * 0.24), secondaryColor, particleAlpha, gridSize * 0.022);
        } else {
            drawGlowParticle(ctx, px, py, gridSize * (0.08 + random * 0.13), color, particleAlpha * 0.58, secondaryColor);
        }
    }

    if (style === 'storm' && /storm of vengeance/i.test(params.spellName || '')) {
        const stormCycle = (progress * 3) % 1;
        const flash = clamp01(1 - Math.abs(stormCycle - 0.18) / 0.16);
        const fieldRadius = Math.min(radius, gridSize * 12);

        for (let bolt = 0; bolt < 3; bolt++) {
            const boltSeed = seed + Math.floor(progress * 3) * 41 + bolt * 71;
            const startAngle = seededRandom(boltSeed) * TAU;
            const endAngle = seededRandom(boltSeed + 2.3) * TAU;
            const sx = x + Math.cos(startAngle) * fieldRadius * (0.45 + seededRandom(boltSeed + 4.2) * 0.5);
            const sy = y + Math.sin(startAngle) * fieldRadius * (0.45 + seededRandom(boltSeed + 5.8) * 0.5);
            const ex = x + Math.cos(endAngle) * fieldRadius * seededRandom(boltSeed + 7.1) * 0.7;
            const ey = y + Math.sin(endAngle) * fieldRadius * seededRandom(boltSeed + 8.6) * 0.7;
            const dx = ex - sx;
            const dy = ey - sy;
            const length = Math.hypot(dx, dy) || 1;
            const nx = -dy / length;
            const ny = dx / length;

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            for (let segment = 1; segment <= 8; segment++) {
                const t = segment / 8;
                const jitter = (seededRandom(boltSeed + segment * 3.7) - 0.5) * gridSize * 0.55 * Math.sin(t * Math.PI);
                ctx.lineTo(sx + dx * t + nx * jitter, sy + dy * t + ny * jitter);
            }
            ctx.strokeStyle = colorWithAlpha('#38bdf8', alpha * flash * 0.75);
            ctx.lineWidth = gridSize * 0.085;
            ctx.stroke();
            ctx.strokeStyle = colorWithAlpha('#ffffff', alpha * flash);
            ctx.lineWidth = gridSize * 0.024;
            ctx.stroke();
        }

        ctx.strokeStyle = colorWithAlpha('#ffffff', alpha * (1 - stormCycle) * 0.38);
        ctx.lineWidth = gridSize * 0.045;
        ctx.beginPath();
        ctx.arc(x, y, fieldRadius * stormCycle, 0, TAU);
        ctx.stroke();

        for (let i = 0; i < 18; i++) {
            const eventSeed = seed + i * 17.2;
            const angle = seededRandom(eventSeed) * TAU;
            const distance = fieldRadius * Math.sqrt(seededRandom(eventSeed + 3.4));
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            const eventPulse = 0.25 + Math.abs(Math.sin(progress * TAU * 4 + i)) * 0.55;
            if (i % 3 === 0) {
                drawGlowParticle(ctx, px, py, gridSize * 0.07, '#84cc16', alpha * eventPulse, '#d9f99d');
            } else {
                drawSpark(ctx, px, py, Math.PI * 0.72, gridSize * (0.14 + seededRandom(eventSeed + 7.2) * 0.2), '#f8fafc', alpha * eventPulse * 0.72, gridSize * 0.022);
            }
        }
    }

    drawSegmentedRing(ctx, x, y, radius * 0.94, cyclePhase(progress), secondaryColor, alpha * 0.22, 18, gridSize * 0.02);
};

const renderSummon = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#f59e0b';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const reveal = params.persistent ? 1 : clamp01(progress / 0.48);
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.82, params.style === 'void');
    drawSegmentedRing(ctx, x, y, radius * (0.92 - reveal * 0.12), cyclePhase(progress), secondaryColor, alpha * 0.68, 12, gridSize * 0.034);
    drawSegmentedRing(ctx, x, y, radius * 0.6, cyclePhase(progress, -2), color, alpha * 0.55, 8, gridSize * 0.026);

    for (let i = 0; i < 30; i++) {
        const angle = seededRandom(seed + i * 3.4) * TAU;
        const distance = radius * (0.16 + seededRandom(seed + i * 7.6) * 0.74);
        const life = cycleLife(progress, seededRandom(seed + i), 1 + (i % 2));
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance - life * gridSize * 0.45;
        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(seed + i * 12.1) * 0.06), i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.62, secondaryColor);
    }

    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.42 * reveal);
    ctx.lineWidth = gridSize * 0.035;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.28, Math.PI * 0.12, Math.PI * 0.88);
    ctx.lineTo(x, y - radius * 0.12);
    ctx.closePath();
    ctx.stroke();
};

const renderNature = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#22c55e';
    const secondaryColor = params.secondaryColor || '#bef264';
    const growth = params.persistent ? 1 : clamp01(progress / 0.46);
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);

    for (let i = 0; i < 34; i++) {
        const angle = seededRandom(seed + i * 2.71) * TAU;
        const distance = radius * Math.sqrt(seededRandom(seed + i * 5.19));
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        const height = gridSize * (0.12 + seededRandom(seed + i * 7.33) * (params.style === 'spikes' ? 0.48 : 0.28)) * growth;
        const bend = Math.sin(cyclePhase(progress) + i) * gridSize * 0.05;
        ctx.strokeStyle = colorWithAlpha(i % 5 === 0 ? secondaryColor : color, alpha * (0.28 + growth * 0.46));
        ctx.lineWidth = gridSize * (0.018 + seededRandom(seed + i * 11.2) * 0.018);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + bend, py - height * 0.55, px + bend * 0.4, py - height);
        ctx.stroke();
        if (params.style === 'spikes') drawSpark(ctx, px, py, -Math.PI / 2 + angle * 0.12, height, secondaryColor, alpha * 0.45, gridSize * 0.018);
    }
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed: seed + 80, count: 20, gridSize });
};

const renderWeapon = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#f97316';
    const secondaryColor = params.secondaryColor || '#fff7cc';
    const strike = params.persistent ? 0.45 + Math.sin(progress * TAU) * 0.1 : clamp01(progress / 0.58);
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.62);

    for (let arc = 0; arc < 4; arc++) {
        const rotation = cyclePhase(progress) + arc / 4 * TAU;
        ctx.strokeStyle = colorWithAlpha(arc % 2 ? color : secondaryColor, alpha * 0.6);
        ctx.lineWidth = gridSize * (0.025 + arc * 0.007);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.42 + arc * 0.11), rotation, rotation + Math.PI * (0.35 + strike * 0.5));
        ctx.stroke();
    }
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 24, inward: true, gridSize });
};

const renderPortal = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#8b5cf6';
    const secondaryColor = params.secondaryColor || '#67e8f9';
    const open = params.persistent ? 1 : Math.sin(clamp01(progress) * Math.PI);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const portalDepth = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.82);
    portalDepth.addColorStop(0, colorWithAlpha('#000000', alpha * 0.96));
    portalDepth.addColorStop(0.58, colorWithAlpha('#09051a', alpha * 0.86));
    portalDepth.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = portalDepth;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.82 * (0.45 + open * 0.55), 0, TAU);
    ctx.fill();
    ctx.restore();

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha, true);

    for (let ring = 0; ring < 4; ring++) {
        const ringRadius = radius * (0.35 + ring * 0.16) * (0.5 + open * 0.5);
        drawSegmentedRing(ctx, x, y, ringRadius, cyclePhase(progress, ring % 2 ? -2 : 1), ring % 2 ? color : secondaryColor, alpha * (0.72 - ring * 0.1), 10 + ring * 2, gridSize * (0.04 - ring * 0.005));
    }
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 34, inward: true, gridSize });
    drawGlowParticle(ctx, x, y, gridSize * 0.17, secondaryColor, alpha * 0.8, '#ffffff');
};

const renderGravity = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#e0f2fe';
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha, params.style === 'void');
    for (let ring = 0; ring < 5; ring++) {
        const pulse = (progress + ring * 0.16) % 1;
        ctx.strokeStyle = colorWithAlpha(ring % 2 ? color : secondaryColor, alpha * (1 - pulse) * 0.48);
        ctx.lineWidth = gridSize * (0.035 - ring * 0.004);
        ctx.beginPath();
        ctx.ellipse(x, y, radius * (0.18 + pulse * 0.76), radius * (0.12 + pulse * 0.52), cyclePhase(progress) + ring, 0, TAU);
        ctx.stroke();
    }

    for (let i = 0; i < 32; i++) {
        const angle = seededRandom(seed + i * 4.2) * TAU;
        const start = radius * (0.2 + seededRandom(seed + i * 6.8) * 0.76);
        const life = cycleLife(progress, seededRandom(seed + i * 9.3), 1 + (i % 2));
        const distance = params.style === 'lift' ? start : start * (1 - life * 0.72);
        const lift = params.style === 'lift' ? -Math.sin(life * Math.PI) * gridSize * 0.65 : 0;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance + lift;
        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(seed + i * 12.4) * 0.06), i % 5 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.68, secondaryColor);
    }
};

const renderEarth = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#78716c';
    const secondaryColor = params.secondaryColor || '#d6d3d1';
    const crack = params.persistent ? 1 : clamp01(progress / 0.42);
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.72);

    for (let ring = 0; ring < 3; ring++) {
        const local = cycleLife(progress, ring * 0.25, 2);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * (1 - local) * 0.22);
        ctx.lineWidth = gridSize * (0.045 - ring * 0.008);
        ctx.beginPath();
        ctx.arc(x, y, Math.min(radius, gridSize * 11) * (0.12 + local * 0.88), 0, TAU);
        ctx.stroke();
    }

    for (let branch = 0; branch < 18; branch++) {
        const angle = seededRandom(seed + branch * 3.7) * TAU;
        const length = radius * (0.3 + seededRandom(seed + branch * 8.2) * 0.65) * crack;
        const jitterScale = Math.min(radius * 0.045, gridSize * 1.1);
        ctx.strokeStyle = colorWithAlpha(branch % 4 ? secondaryColor : color, alpha * 0.45);
        ctx.lineWidth = gridSize * (0.018 + seededRandom(seed + branch * 11.1) * 0.02);
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let step = 1; step <= 5; step++) {
            const t = step / 5;
            const jitter = (seededRandom(seed + branch * 13.4 + step) - 0.5) * jitterScale;
            ctx.lineTo(x + Math.cos(angle) * length * t + Math.cos(angle + Math.PI / 2) * jitter, y + Math.sin(angle) * length * t + Math.sin(angle + Math.PI / 2) * jitter);
        }
        ctx.stroke();

        const forkDirection = branch % 2 ? 1 : -1;
        const forkStartX = x + Math.cos(angle) * length * 0.56;
        const forkStartY = y + Math.sin(angle) * length * 0.56;
        const forkAngle = angle + forkDirection * (0.38 + seededRandom(seed + branch * 19.1) * 0.44);
        ctx.beginPath();
        ctx.moveTo(forkStartX, forkStartY);
        ctx.lineTo(
            forkStartX + Math.cos(forkAngle) * length * 0.22,
            forkStartY + Math.sin(forkAngle) * length * 0.22
        );
        ctx.stroke();
    }

    const burstProgress = params.persistent ? progress : clamp01((progress - 0.18) / 0.72);
    const burstAlpha = params.persistent ? Math.sin(progress * Math.PI) : 1;
    drawParticleBurst(ctx, { x, y, progress: burstProgress, count: 24, radius: Math.min(radius, gridSize * 7), color, secondaryColor, seed, size: gridSize * 0.07, gravity: gridSize * 0.18, alpha: alpha * 0.72 * burstAlpha });
};

const renderWater = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#0284c7';
    const secondaryColor = params.secondaryColor || '#bae6fd';
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);

    for (let wave = 0; wave < 7; wave++) {
        const local = (progress + wave * 0.12) % 1;
        ctx.strokeStyle = colorWithAlpha(wave % 3 ? color : secondaryColor, alpha * (1 - local) * 0.48);
        ctx.lineWidth = gridSize * (0.025 + (1 - local) * 0.03);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.16 + local * 0.82), 0, TAU);
        ctx.stroke();
    }
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 30, gridSize });
};

const renderRadiance = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const color = params.color || '#fde047';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);

    if (params.fromX != null && params.toX != null && params.placement === 'directional') {
        const sx = toPixel(params.fromX, gridSize, offsetX);
        const sy = toPixel(params.fromY, gridSize, offsetY);
        const tx = toPixel(params.toX, gridSize, offsetX);
        const ty = toPixel(params.toY, gridSize, offsetY);
        const angle = Math.atan2(ty - sy, tx - sx);
        const length = (params.length || 12) * gridSize;
        const ex = sx + Math.cos(angle) * length;
        const ey = sy + Math.sin(angle) * length;
        const reveal = params.persistent ? 1 : clamp01(progress / 0.42);
        const endX = sx + (ex - sx) * reveal;
        const endY = sy + (ey - sy) * reveal;

        ctx.strokeStyle = colorWithAlpha(color, alpha * 0.34);
        ctx.lineWidth = gridSize * 0.22;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.92);
        ctx.lineWidth = gridSize * 0.055;
        ctx.stroke();

        for (let i = 0; i < 34; i++) {
            const t = seededRandom(seed + i * 5.6) * reveal;
            const scatter = (seededRandom(seed + i * 8.2) - 0.5) * gridSize * 0.28;
            const px = sx + (ex - sx) * t + Math.cos(angle + Math.PI / 2) * scatter;
            const py = sy + (ey - sy) * t + Math.sin(angle + Math.PI / 2) * scatter;
            drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(seed + i) * 0.06), i % 4 ? color : secondaryColor, alpha * 0.62, secondaryColor);
        }
        return;
    }

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);
    for (let ray = 0; ray < 18; ray++) {
        const angle = ray / 18 * TAU + cyclePhase(progress);
        const pulse = 0.55 + Math.sin(progress * TAU * 2 + ray) * 0.16;
        drawSpark(ctx, x + Math.cos(angle) * radius * 0.15, y + Math.sin(angle) * radius * 0.15, angle, radius * pulse, ray % 4 ? color : secondaryColor, alpha * 0.58, gridSize * 0.026);
    }
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha, seed, count: 28, gridSize });
};

const renderRevival = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#facc15';
    const secondaryColor = params.secondaryColor || '#ffffff';
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);

    for (let ring = 0; ring < 4; ring++) {
        const local = (progress + ring * 0.2) % 1;
        ctx.strokeStyle = colorWithAlpha(ring % 2 ? color : secondaryColor, alpha * (1 - local) * 0.56);
        ctx.lineWidth = gridSize * 0.03;
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.2 + local * 0.76), 0, TAU);
        ctx.stroke();
    }

    for (let i = 0; i < 34; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 7.3), 1 + (i % 2));
        const angle = seededRandom(seed + i * 4.1) * TAU;
        const distance = radius * (0.12 + seededRandom(seed + i * 9.7) * 0.72) * (1 - life * 0.35);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance - Math.sin(life * Math.PI) * gridSize * 0.7;
        drawGlowParticle(ctx, px, py, gridSize * (0.04 + seededRandom(seed + i * 11.4) * 0.065), i % 5 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.72, secondaryColor);
    }
    drawGlowParticle(ctx, x, y, gridSize * 0.26, color, alpha * 0.72, secondaryColor);
};

const renderCosmic = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#7c3aed';
    const secondaryColor = params.secondaryColor || '#67e8f9';
    const style = params.style || 'void';

    if (style !== 'wish') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        const voidGradient = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius * 0.96);
        voidGradient.addColorStop(0, colorWithAlpha('#000000', alpha * 0.96));
        voidGradient.addColorStop(0.62, colorWithAlpha('#03020a', alpha * 0.88));
        voidGradient.addColorStop(1, colorWithAlpha('#03020a', 0));
        ctx.fillStyle = voidGradient;
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.96, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha, style !== 'wish');

    const colors = style === 'wish'
        ? ['#ffffff', '#67e8f9', '#f0abfc', '#fde68a', '#86efac']
        : [color, secondaryColor, '#ffffff'];
    for (let i = 0; i < 42; i++) {
        const angle = seededRandom(seed + i * 3.14) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = Math.min(radius, gridSize * 12) * Math.sqrt(seededRandom(seed + i * 5.73));
        const twinkle = 0.2 + Math.abs(Math.sin(cyclePhase(progress, 2) + i * 2.1)) * 0.65;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + i * 8.61) * 0.065), colors[i % colors.length], alpha * twinkle, '#ffffff');
    }

    for (let arm = 0; arm < 7; arm++) {
        ctx.strokeStyle = colorWithAlpha(colors[arm % colors.length], alpha * 0.4);
        ctx.lineWidth = gridSize * 0.025;
        ctx.beginPath();
        for (let step = 0; step <= 24; step++) {
            const t = step / 24;
            const angle = arm / 7 * TAU + cyclePhase(progress, style === 'wish' ? 1 : -1) + t * Math.PI * 1.35;
            const distance = radius * (0.12 + t * 0.76);
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
    }

    if (style === 'wish') {
        const surge = Math.sin(clamp01(progress / 0.82) * Math.PI);
        for (let ring = 0; ring < 5; ring++) {
            const local = clamp01((progress - ring * 0.055) / 0.72);
            const ringColor = colors[ring % colors.length];
            ctx.strokeStyle = colorWithAlpha(ringColor, alpha * (1 - local) * 0.82);
            ctx.lineWidth = gridSize * (0.06 - ring * 0.007);
            ctx.beginPath();
            ctx.arc(x, y, radius * (0.12 + local * 0.96), 0, TAU);
            ctx.stroke();
        }

        for (let ray = 0; ray < 24; ray++) {
            const angle = ray / 24 * TAU + cyclePhase(progress, ray % 2 ? -1 : 1);
            const inner = radius * 0.12;
            const rayLength = radius * (0.45 + surge * (0.42 + (ray % 4) * 0.08));
            drawSpark(
                ctx,
                x + Math.cos(angle) * inner,
                y + Math.sin(angle) * inner,
                angle,
                rayLength,
                colors[ray % colors.length],
                alpha * surge * 0.7,
                gridSize * 0.024
            );
        }

        drawParticleBurst(ctx, {
            x,
            y,
            progress: clamp01((progress - 0.16) / 0.72),
            count: 30,
            radius: radius * 1.08,
            color,
            secondaryColor,
            seed: seed + 900,
            size: gridSize * 0.065,
            alpha: alpha * 0.86
        });
    }

    drawGlowParticle(ctx, x, y, gridSize * (style === 'wish' ? 0.62 : 0.2), secondaryColor, alpha * 0.94, '#ffffff');
};

const renderOrb = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#f97316';
    const secondaryColor = params.secondaryColor || '#fde68a';
    const pulse = 0.82 + Math.sin(progress * TAU * 2) * 0.12;
    drawGlowParticle(ctx, x, y, radius * 0.82 * pulse, color, alpha * 0.8, secondaryColor);
    drawGlowParticle(ctx, x, y, radius * 0.36, secondaryColor, alpha, '#ffffff');
    drawOrbitMotes(ctx, { x, y, radius: radius * 1.35, progress, color, secondaryColor, alpha, seed, count: 30, gridSize });
};

const renderFogCloud = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#94a3b8';
    const secondaryColor = params.secondaryColor || '#f8fafc';

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.clip();

    const field = ctx.createRadialGradient(x, y, radius * 0.04, x, y, radius);
    field.addColorStop(0, colorWithAlpha('#cbd5e1', alpha * 0.27));
    field.addColorStop(0.48, colorWithAlpha(color, alpha * 0.26));
    field.addColorStop(0.82, colorWithAlpha('#64748b', alpha * 0.18));
    field.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = field;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();

    for (let bank = 0; bank < 9; bank++) {
        const bankSeed = seed + bank * 17.3;
        const baseAngle = seededRandom(bankSeed) * TAU;
        const driftAngle = baseAngle + Math.sin(cyclePhase(progress) + bank * 0.8) * (bank % 2 ? 0.22 : -0.18);
        const distance = radius * (0.12 + seededRandom(bankSeed + 3.7) * 0.5);
        const px = x + Math.cos(driftAngle) * distance;
        const py = y + Math.sin(driftAngle) * distance * 0.68;
        const bankRadius = radius * (0.34 + seededRandom(bankSeed + 6.4) * 0.24);
        const bankGradient = ctx.createRadialGradient(px, py, bankRadius * 0.05, px, py, bankRadius);
        bankGradient.addColorStop(0, colorWithAlpha(bank % 3 === 0 ? secondaryColor : '#cbd5e1', alpha * (0.1 + seededRandom(bankSeed + 9.2) * 0.06)));
        bankGradient.addColorStop(0.6, colorWithAlpha(color, alpha * 0.075));
        bankGradient.addColorStop(1, colorWithAlpha(color, 0));
        ctx.fillStyle = bankGradient;
        ctx.beginPath();
        ctx.arc(px, py, bankRadius, 0, TAU);
        ctx.fill();
    }

    ctx.lineCap = 'round';
    for (let wisp = 0; wisp < 5; wisp++) {
        const wispSeed = seed + 300 + wisp * 13.4;
        const rotation = seededRandom(wispSeed) * TAU + Math.sin(cyclePhase(progress) + wisp) * (wisp % 2 ? 0.14 : -0.11);
        const lane = (seededRandom(wispSeed + 2.8) - 0.5) * radius * 0.8;
        const drift = Math.sin(cyclePhase(progress) + wisp * 1.3) * gridSize * 0.16;
        const bend = (seededRandom(wispSeed + 5.1) - 0.5) * radius * 0.7;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.strokeStyle = colorWithAlpha(wisp % 3 === 0 ? secondaryColor : '#cbd5e1', alpha * (0.025 + seededRandom(wispSeed + 7.4) * 0.022));
        ctx.lineWidth = gridSize * (0.08 + seededRandom(wispSeed + 9.7) * 0.1);
        ctx.beginPath();
        ctx.moveTo(-radius * 0.78, lane + drift);
        ctx.bezierCurveTo(
            -radius * 0.3,
            lane + bend,
            radius * 0.3,
            lane - bend,
            radius * 0.78,
            lane - drift * 0.7
        );
        ctx.stroke();
        ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
        const life = cycleLife(progress, seededRandom(seed + 470 + i * 5.9), 1 + (i % 2));
        const angle = seededRandom(seed + 500 + i * 7.2) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = radius * (0.2 + seededRandom(seed + 540 + i * 3.3) * 0.68);
        const moteAlpha = alpha * Math.sin(life * Math.PI) * 0.13;
        drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.72, gridSize * 0.022, i % 4 ? color : secondaryColor, moteAlpha, secondaryColor);
    }
    ctx.restore();
};

const renderHellishRebuke = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#ff4500';
    const secondaryColor = params.secondaryColor || '#ffd166';
    const ignition = clamp01((progress - 0.14) / 0.26);
    const eruption = clamp01((progress - 0.28) / 0.48);
    const flare = Math.sin(eruption * Math.PI);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const scorch = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.92);
    scorch.addColorStop(0, colorWithAlpha('#2b0a06', alpha * flare * 0.64));
    scorch.addColorStop(0.62, colorWithAlpha('#7c1d12', alpha * flare * 0.3));
    scorch.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = scorch;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.38 + eruption * 0.5), 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let rune = 0; rune < 7; rune++) {
        const angle = rune / 7 * TAU - cyclePhase(progress, 0.75);
        const distance = radius * (0.38 + ignition * 0.22);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * (0.12 + ignition * 0.14), rune % 3 ? color : secondaryColor, alpha * ignition * (1 - eruption * 0.48) * 0.68, gridSize * 0.018);
    }

    for (let i = 0; i < 34; i++) {
        const random = seededRandom(seed + i * 7.9);
        const angle = random * TAU + Math.sin(progress * TAU + i) * 0.1;
        const distance = radius * (0.1 + seededRandom(seed + i * 3.1) * 0.82) * eruption;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance * 0.78;
        const flameAlpha = alpha * flare * (0.4 + seededRandom(seed + i * 5.7) * 0.48);
        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(seed + i * 9.3) * 0.065), i % 4 ? color : secondaryColor, flameAlpha, secondaryColor);
        if (i % 5 === 0) drawSpark(ctx, px, py, angle, gridSize * 0.24 * (1 - eruption * 0.35), secondaryColor, flameAlpha * 0.74, gridSize * 0.016);
    }
    ctx.restore();
};

const renderFlamingSphere = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#ff4500';
    const secondaryColor = params.secondaryColor || '#ffd166';
    const tokenRadius = Math.max(gridSize * 0.42, radius * 0.7);
    const roll = cyclePhase(progress);
    const pulse = 0.9 + Math.sin(cyclePhase(progress, 2)) * 0.08;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorWithAlpha('#120602', alpha * 0.34);
    ctx.beginPath();
    ctx.ellipse(x, y + gridSize * 0.16, tokenRadius * 0.84, tokenRadius * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const tokenGlow = ctx.createRadialGradient(x, y, tokenRadius * 0.18, x, y, tokenRadius);
    tokenGlow.addColorStop(0, colorWithAlpha('#fff7cc', alpha * 0.62));
    tokenGlow.addColorStop(0.36, colorWithAlpha(secondaryColor, alpha * 0.64));
    tokenGlow.addColorStop(0.78, colorWithAlpha(color, alpha * 0.44));
    tokenGlow.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = tokenGlow;
    ctx.beginPath();
    ctx.arc(x, y, tokenRadius * pulse, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.72);
    ctx.lineWidth = gridSize * 0.035;
    ctx.beginPath();
    ctx.arc(x, y, tokenRadius, 0, TAU);
    ctx.stroke();

    for (let tongue = 0; tongue < 14; tongue++) {
        const angle = tongue / 14 * TAU + roll;
        const inner = tokenRadius * (0.38 + seededRandom(seed + tongue * 4.2) * 0.2);
        const outer = tokenRadius * (0.9 + seededRandom(seed + tongue * 8.1) * 0.42);
        drawSpark(ctx, x + Math.cos(angle) * inner, y + Math.sin(angle) * inner, angle, outer - inner, tongue % 3 ? color : secondaryColor, alpha * 0.62, gridSize * 0.028);
    }

    for (let i = 0; i < 24; i++) {
        const life = cycleLife(progress, seededRandom(seed + 900 + i * 6.1), 1 + (i % 2));
        const angle = seededRandom(seed + 970 + i * 3.8) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = tokenRadius * (0.55 + seededRandom(seed + 1040 + i * 2.7) * 0.9) * (0.72 + life * 0.38);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance * 0.78 - life * gridSize * 0.24;
        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 1080 + i * 9.4) * 0.045), i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.72, secondaryColor);
    }
    ctx.restore();
};

const renderInvisibility = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#93c5fd';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const reveal = params.persistent ? 1 : clamp01(progress / 0.34);
    const tokenRadius = gridSize * 0.46;
    const shimmer = 0.5 + Math.sin(cyclePhase(progress, 2)) * 0.5;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (let echo = 0; echo < 3; echo++) {
        const angle = cyclePhase(progress, echo % 2 ? -1 : 1) + echo / 3 * TAU;
        const offset = gridSize * (0.018 + echo * 0.018);
        ctx.setLineDash([gridSize * 0.065, gridSize * 0.095]);
        ctx.lineDashOffset = Math.sin(cyclePhase(progress) + echo) * gridSize * 0.08;
        ctx.strokeStyle = colorWithAlpha(echo === 0 ? secondaryColor : color, alpha * reveal * (0.26 - echo * 0.05));
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * offset, y + Math.sin(angle) * offset, tokenRadius * (0.9 + echo * 0.055), 0, TAU);
        ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 9.7), 1 + (i % 2));
        const angle = seededRandom(seed + i * 4.6) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = tokenRadius * (0.72 + seededRandom(seed + i * 2.2) * 0.3);
        const shimmer = Math.sin(life * Math.PI);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + shimmer * 0.022), i % 4 ? color : secondaryColor, alpha * reveal * shimmer * 0.48, secondaryColor);
    }

    drawSpark(ctx, x, y - tokenRadius, Math.PI / 2, gridSize * (0.08 + shimmer * 0.08), secondaryColor, alpha * reveal * (0.18 + shimmer * 0.3), gridSize * 0.01);
    ctx.restore();
};

const renderSpikeGrowth = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#15803d';
    const secondaryColor = params.secondaryColor || '#bef264';
    const growth = params.persistent ? 1 : clamp01(progress / 0.42);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const ground = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
    ground.addColorStop(0, colorWithAlpha('#173d1d', alpha * 0.32));
    ground.addColorStop(0.7, colorWithAlpha(color, alpha * 0.18));
    ground.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();

    for (let i = 0; i < 46; i++) {
        const random = seededRandom(seed + i * 5.3);
        const angle = random * TAU;
        const distance = radius * Math.sqrt(seededRandom(seed + i * 7.9));
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        const spikeAngle = seededRandom(seed + i * 11.6) * TAU + Math.sin(cyclePhase(progress) + i) * 0.08;
        const length = gridSize * (0.12 + seededRandom(seed + i * 13.1) * 0.26) * growth;
        const width = gridSize * (0.035 + seededRandom(seed + i * 17.4) * 0.042) * growth;
        const tipX = px + Math.cos(spikeAngle) * length;
        const tipY = py + Math.sin(spikeAngle) * length;
        const normalX = -Math.sin(spikeAngle) * width;
        const normalY = Math.cos(spikeAngle) * width;

        ctx.fillStyle = colorWithAlpha(i % 5 === 0 ? secondaryColor : color, alpha * (0.42 + seededRandom(seed + i * 19.7) * 0.28));
        ctx.beginPath();
        ctx.moveTo(px + normalX, py + normalY);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(px - normalX, py - normalY);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
        const life = cycleLife(progress, seededRandom(seed + 1300 + i * 8.4), 1 + (i % 2));
        const angle = seededRandom(seed + 1370 + i * 3.1) * TAU;
        const distance = radius * (0.16 + seededRandom(seed + 1420 + i * 6.2) * 0.76);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * 0.025, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.34, secondaryColor);
    }
    ctx.restore();
};

const renderTinyHut = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#6366f1';
    const secondaryColor = params.secondaryColor || '#e0e7ff';

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const dome = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
    dome.addColorStop(0, colorWithAlpha('#c7d2fe', alpha * 0.14));
    dome.addColorStop(0.56, colorWithAlpha(color, alpha * 0.12));
    dome.addColorStop(0.88, colorWithAlpha('#312e81', alpha * 0.2));
    dome.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.78);
    ctx.lineWidth = gridSize * 0.045;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.95 + Math.sin(cyclePhase(progress, 2)) * 0.012), 0, TAU);
    ctx.stroke();

    for (let ring = 0; ring < 3; ring++) {
        const ringRadius = radius * (0.38 + ring * 0.2);
        drawSegmentedRing(ctx, x, y, ringRadius, cyclePhase(progress, ring % 2 ? -1 : 1), ring === 2 ? secondaryColor : color, alpha * (0.25 + ring * 0.1), 10 + ring * 2, gridSize * 0.018);
    }

    for (let i = 0; i < 26; i++) {
        const life = cycleLife(progress, seededRandom(seed + 1600 + i * 5.1), 1 + (i % 2));
        const angle = seededRandom(seed + 1680 + i * 8.4) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = radius * (0.72 + seededRandom(seed + 1740 + i * 2.6) * 0.24);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * (0.022 + seededRandom(seed + 1800 + i * 3.7) * 0.03), i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.54, secondaryColor);
    }
    ctx.restore();
};

const drawSignatureTokenBase = (ctx, x, y, radius, color, secondaryColor, alpha) => {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const base = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
    base.addColorStop(0, colorWithAlpha(color, alpha * 0.18));
    base.addColorStop(0.72, colorWithAlpha(color, alpha * 0.08));
    base.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.58);
    ctx.lineWidth = Math.max(1, radius * 0.07);
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.92, 0, TAU);
    ctx.stroke();
    ctx.restore();
};

const renderArcaneEye = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#e0f2fe';
    const tokenRadius = gridSize * 0.43;
    const scanAngle = cyclePhase(progress);
    const blink = 0.78 + Math.sin(cyclePhase(progress, 2)) * 0.18;

    drawSignatureTokenBase(ctx, x, y, tokenRadius, color, secondaryColor, alpha);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const scanRadius = gridSize * 1.45;
    const scan = ctx.createRadialGradient(x, y, 0, x, y, scanRadius);
    scan.addColorStop(0, colorWithAlpha(color, alpha * 0.13));
    scan.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = scan;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, scanRadius, scanAngle - 0.25, scanAngle + 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y);
    ctx.rotate(scanAngle);
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.88);
    ctx.lineWidth = gridSize * 0.03;
    ctx.beginPath();
    ctx.ellipse(0, 0, tokenRadius * 0.58, tokenRadius * 0.31 * blink, 0, 0, TAU);
    ctx.stroke();
    drawGlowParticle(ctx, 0, 0, gridSize * 0.09, color, alpha * 0.92, secondaryColor);
    drawGlowParticle(ctx, Math.cos(scanAngle) * gridSize * 0.02, 0, gridSize * 0.035, '#020617', alpha * 0.9, color);
    ctx.restore();

    drawOrbitMotes(ctx, { x, y, radius: tokenRadius * 1.15, progress, color, secondaryColor, alpha, seed, count: 12, gridSize });
};

const renderGuardianOfFaith = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#ffd700';
    const secondaryColor = params.secondaryColor || '#fffacd';
    const tokenRadius = gridSize * 0.48;
    const pulse = 0.86 + Math.sin(cyclePhase(progress, 2)) * 0.08;

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.34);
    drawSegmentedRing(ctx, x, y, radius * 0.92, cyclePhase(progress), secondaryColor, alpha * 0.34, 16, gridSize * 0.022);
    drawSignatureTokenBase(ctx, x, y, tokenRadius, color, secondaryColor, alpha);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y);
    ctx.fillStyle = colorWithAlpha(color, alpha * 0.72);
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.88);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.moveTo(0, -tokenRadius * 0.7 * pulse);
    ctx.lineTo(tokenRadius * 0.34, 0);
    ctx.lineTo(0, tokenRadius * 0.72);
    ctx.lineTo(-tokenRadius * 0.34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let wing = -1; wing <= 1; wing += 2) {
        ctx.beginPath();
        ctx.moveTo(wing * tokenRadius * 0.1, -tokenRadius * 0.25);
        ctx.quadraticCurveTo(wing * tokenRadius * 0.92, -tokenRadius * 0.48, wing * tokenRadius * 0.72, tokenRadius * 0.42);
        ctx.quadraticCurveTo(wing * tokenRadius * 0.42, tokenRadius * 0.18, wing * tokenRadius * 0.12, tokenRadius * 0.12);
        ctx.stroke();
    }
    ctx.restore();

    for (let ray = 0; ray < 8; ray++) {
        const angle = ray / 8 * TAU + cyclePhase(progress, ray % 2 ? -1 : 1);
        const inner = radius * 0.78;
        drawSpark(ctx, x + Math.cos(angle) * inner, y + Math.sin(angle) * inner, angle, gridSize * 0.24, ray % 3 ? color : secondaryColor, alpha * 0.42, gridSize * 0.016);
    }
    drawOrbitMotes(ctx, { x, y, radius: radius * 0.88, progress, color, secondaryColor, alpha, seed, count: 20, inward: true, gridSize });
};

const renderHuntersMark = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#b45309';
    const secondaryColor = params.secondaryColor || '#fef3c7';
    const tokenRadius = gridSize * 0.5;
    const pulse = 0.86 + Math.sin(cyclePhase(progress, 2)) * 0.08;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const markField = ctx.createRadialGradient(x, y, 0, x, y, tokenRadius * 1.1);
    markField.addColorStop(0, colorWithAlpha('#291507', alpha * 0.28));
    markField.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = markField;
    ctx.beginPath();
    ctx.arc(x, y, tokenRadius * 1.1, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawSegmentedRing(ctx, x, y, tokenRadius * pulse, cyclePhase(progress), secondaryColor, alpha * 0.56, 8, gridSize * 0.018);
    for (let slash = -1; slash <= 1; slash++) {
        const offset = slash * gridSize * 0.1;
        drawSpark(ctx, x - gridSize * 0.16 + offset, y + gridSize * 0.16, -Math.PI / 2 - 0.25, gridSize * 0.34, slash === 0 ? secondaryColor : color, alpha * 0.68, gridSize * 0.025);
    }
    for (let chevron = 0; chevron < 6; chevron++) {
        const angle = chevron / 6 * TAU - cyclePhase(progress);
        const px = x + Math.cos(angle) * tokenRadius * 0.82;
        const py = y + Math.sin(angle) * tokenRadius * 0.82;
        drawSpark(ctx, px, py, angle + Math.PI, gridSize * 0.12, secondaryColor, alpha * 0.36, gridSize * 0.012);
    }
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius: tokenRadius, progress, color, secondaryColor, alpha, seed, count: 10, inward: true, gridSize });
};

const renderHexMark = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#6d28d9';
    const secondaryColor = params.secondaryColor || '#f472b6';
    const tokenRadius = gridSize * 0.52;

    drawSoftField(ctx, x, y, tokenRadius * 1.15, color, secondaryColor, alpha * 0.68, true);
    drawSegmentedRing(ctx, x, y, tokenRadius, cyclePhase(progress, -1), secondaryColor, alpha * 0.5, 6, gridSize * 0.022);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let barb = 0; barb < 6; barb++) {
        const angle = barb / 6 * TAU + Math.sin(cyclePhase(progress) + barb) * 0.12;
        const outer = tokenRadius * 0.92;
        drawSpark(ctx, x + Math.cos(angle) * outer, y + Math.sin(angle) * outer, angle + Math.PI, tokenRadius * 0.52, barb % 2 ? color : secondaryColor, alpha * 0.62, gridSize * 0.022);
    }
    drawGlowParticle(ctx, x, y, gridSize * 0.09, '#12051f', alpha * 0.9, color);
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius: tokenRadius * 1.08, progress, color, secondaryColor, alpha, seed, count: 14, inward: true, gridSize });
};

const renderFly = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#f8fafc';
    const tokenRadius = gridSize * 0.5;
    const lift = 0.5 + Math.sin(cyclePhase(progress)) * 0.5;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorWithAlpha('#020617', alpha * (0.22 + lift * 0.1));
    ctx.beginPath();
    ctx.ellipse(x, y + gridSize * (0.34 + lift * 0.05), tokenRadius * (0.76 - lift * 0.1), tokenRadius * 0.22, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = colorWithAlpha(color, alpha * (0.24 + lift * 0.12));
    ctx.lineWidth = gridSize * 0.018;
    ctx.beginPath();
    ctx.ellipse(x, y + gridSize * (0.34 + lift * 0.05), tokenRadius * (0.92 - lift * 0.1), tokenRadius * 0.29, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let side = -1; side <= 1; side += 2) {
        const wingPulse = Math.sin(cyclePhase(progress, side) + side * 0.8) * gridSize * 0.05;
        ctx.strokeStyle = colorWithAlpha(side < 0 ? color : secondaryColor, alpha * 0.42);
        ctx.lineWidth = gridSize * 0.024;
        ctx.beginPath();
        ctx.moveTo(x + side * tokenRadius * 0.48, y + tokenRadius * 0.06);
        ctx.bezierCurveTo(
            x + side * tokenRadius * 0.92, y - tokenRadius * 0.44 - wingPulse,
            x + side * tokenRadius * 1.28, y - tokenRadius * 0.12 + wingPulse,
            x + side * tokenRadius * 1.08, y + tokenRadius * 0.36
        );
        ctx.stroke();
    }

    for (let arc = 0; arc < 3; arc++) {
        const phase = cyclePhase(progress, arc % 2 ? -1 : 1) + arc / 3 * TAU;
        ctx.strokeStyle = colorWithAlpha(arc === 0 ? secondaryColor : color, alpha * (0.22 + arc * 0.08));
        ctx.lineWidth = gridSize * (0.014 + arc * 0.005);
        ctx.beginPath();
        ctx.arc(x, y, tokenRadius * (0.72 + arc * 0.18), phase, phase + Math.PI * 0.72);
        ctx.stroke();
    }

    for (let i = 0; i < 18; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 7.7), 1 + (i % 2));
        const angle = seededRandom(seed + i * 4.1) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = tokenRadius * (0.44 + seededRandom(seed + i * 9.3) * 0.72);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance * 0.42 + gridSize * 0.22 - life * gridSize * 0.58;
        const particleAlpha = alpha * Math.sin(life * Math.PI) * 0.64;
        drawGlowParticle(ctx, px, py, gridSize * 0.03, i % 4 ? color : secondaryColor, particleAlpha, secondaryColor);
    }
    ctx.restore();
};

const renderAnimateObjects = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#a78bfa';
    const secondaryColor = params.secondaryColor || '#f8fafc';

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.3);
    drawSegmentedRing(ctx, x, y, radius * 0.82, cyclePhase(progress, -1), color, alpha * 0.3, 16, gridSize * 0.018);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
        const seedOffset = seed + i * 21.7;
        const direction = i % 2 ? -1 : 1;
        const angle = i / 8 * TAU + cyclePhase(progress, direction);
        const distance = radius * (0.32 + seededRandom(seedOffset) * 0.5);
        const bob = Math.sin(cyclePhase(progress, 2) + i * 1.4) * gridSize * 0.08;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance * 0.72 + bob;
        const rotation = angle + cyclePhase(progress, direction * 2);
        const size = gridSize * (0.1 + seededRandom(seedOffset + 4.8) * 0.08);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rotation);
        ctx.strokeStyle = colorWithAlpha(i % 3 ? secondaryColor : color, alpha * 0.76);
        ctx.fillStyle = colorWithAlpha(color, alpha * 0.32);
        ctx.lineWidth = gridSize * 0.018;
        if (i % 4 === 0) {
            ctx.strokeRect(-size * 0.55, -size * 0.42, size * 1.1, size * 0.84);
        } else if (i % 4 === 1) {
            ctx.beginPath();
            ctx.moveTo(0, -size);
            ctx.lineTo(size * 0.45, size * 0.5);
            ctx.lineTo(-size * 0.45, size * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (i % 4 === 2) {
            ctx.beginPath();
            ctx.moveTo(0, -size);
            ctx.lineTo(0, size);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-size * 0.35, -size * 0.25);
            ctx.lineTo(size * 0.35, -size * 0.25);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.55, 0, TAU);
            ctx.stroke();
        }
        ctx.restore();

        drawGlowParticle(ctx, px - Math.cos(angle) * gridSize * 0.12, py - Math.sin(angle) * gridSize * 0.12, gridSize * 0.028, i % 3 ? color : secondaryColor, alpha * 0.48, secondaryColor);
    }
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius: radius * 0.92, progress, color, secondaryColor, alpha, seed: seed + 400, count: 16, gridSize });
};

const renderHeatMetal = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#ef4444';
    const secondaryColor = params.secondaryColor || '#fbbf24';
    const radius = gridSize * 0.54;
    const pulse = 0.5 + Math.sin(cyclePhase(progress, 2)) * 0.5;

    drawSoftField(ctx, x, y, radius * 1.28, color, secondaryColor, alpha * (0.56 + pulse * 0.2));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let plate = 0; plate < 5; plate++) {
        const angle = plate / 5 * TAU + cyclePhase(progress, 0.2);
        ctx.strokeStyle = colorWithAlpha(plate % 2 ? secondaryColor : color, alpha * (0.5 + pulse * 0.26));
        ctx.lineWidth = gridSize * (0.05 + plate % 2 * 0.014);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.48 + plate % 2 * 0.18), angle, angle + 0.7);
        ctx.stroke();
    }
    drawSegmentedRing(ctx, x, y, radius * 0.9, cyclePhase(progress, -0.5), '#fb923c', alpha * 0.54, 10, gridSize * 0.025);
    for (let i = 0; i < 18; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 5.7), 1 + i % 2);
        const angle = seededRandom(seed + i * 8.2) * TAU;
        const distance = radius * (0.38 + seededRandom(seed + i * 2.4) * 0.58);
        const px = x + Math.cos(angle) * distance + Math.sin(life * TAU + i) * gridSize * 0.04;
        const py = y + Math.sin(angle) * distance - life * gridSize * 0.48;
        const emberAlpha = alpha * Math.sin(life * Math.PI) * 0.72;
        drawGlowParticle(ctx, px, py, gridSize * 0.035, i % 3 ? color : secondaryColor, emberAlpha, '#fff7ed');
    }
    ctx.restore();
};

const renderBlink = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#7c3aed';
    const secondaryColor = params.secondaryColor || '#67e8f9';
    const ethereal = Math.max(0, Math.sin(cyclePhase(progress)));
    const seam = radius * (0.52 + ethereal * 0.34);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const voidGradient = ctx.createRadialGradient(x, y, 0, x, y, seam);
    voidGradient.addColorStop(0, colorWithAlpha('#020617', alpha * ethereal * 0.78));
    voidGradient.addColorStop(0.72, colorWithAlpha('#312e81', alpha * ethereal * 0.28));
    voidGradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = voidGradient;
    ctx.beginPath();
    ctx.arc(x, y, seam, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let arc = 0; arc < 4; arc++) {
        const phase = cyclePhase(progress, arc % 2 ? -1 : 1) + arc * Math.PI / 2;
        ctx.strokeStyle = colorWithAlpha(arc % 2 ? secondaryColor : color, alpha * (0.34 + ethereal * 0.4));
        ctx.lineWidth = gridSize * (0.022 + arc % 2 * 0.012);
        ctx.beginPath();
        ctx.arc(x, y, seam * (0.72 + arc * 0.13), phase, phase + 1.05);
        ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 6.1), 2);
        const angle = seededRandom(seed + i * 4.7) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = seam * (0.28 + life * 0.9);
        drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, gridSize * 0.032, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.62, secondaryColor);
    }
    ctx.restore();
};

const renderSilence = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#64748b';
    const secondaryColor = params.secondaryColor || '#cbd5e1';

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const hush = ctx.createRadialGradient(x, y, 0, x, y, radius);
    hush.addColorStop(0, colorWithAlpha('#0f172a', alpha * 0.22));
    hush.addColorStop(0.78, colorWithAlpha(color, alpha * 0.13));
    hush.addColorStop(1, colorWithAlpha('#020617', alpha * 0.42));
    ctx.fillStyle = hush;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let wave = 0; wave < 8; wave++) {
        const life = cycleLife(progress, wave / 8, 1);
        const waveRadius = radius * (0.12 + life * 0.84);
        const arcAngle = seededRandom(seed + wave * 4.2) * TAU;
        ctx.strokeStyle = colorWithAlpha(wave % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.24);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        ctx.arc(x, y, waveRadius, arcAngle, arcAngle + Math.PI * (0.48 + wave % 3 * 0.18));
        ctx.stroke();
    }
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, -1 / 7), secondaryColor, alpha * 0.48, 28, gridSize * 0.026);
    for (let i = 0; i < 24; i++) {
        const angle = i / 24 * TAU;
        const flicker = 0.55 + Math.sin(cyclePhase(progress, 2) + i) * 0.25;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        drawGlowParticle(ctx, px, py, gridSize * 0.025, i % 4 ? color : secondaryColor, alpha * flicker, secondaryColor);
    }
    ctx.restore();
};

const renderAntimagicField = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#64748b';
    const secondaryColor = params.secondaryColor || '#e2e8f0';
    const magicColors = ['#f97316', '#38bdf8', '#a78bfa', '#22c55e', '#facc15'];

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const nullField = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
    nullField.addColorStop(0, colorWithAlpha('#050607', alpha * 0.48));
    nullField.addColorStop(0.72, colorWithAlpha('#111827', alpha * 0.34));
    nullField.addColorStop(1, colorWithAlpha(color, alpha * 0.16));
    ctx.fillStyle = nullField;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();

    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 0.1), secondaryColor, alpha * 0.56, 20, gridSize * 0.028);
    drawSegmentedRing(ctx, x, y, radius * 0.88, cyclePhase(progress, -0.125), color, alpha * 0.48, 16, gridSize * 0.02);
    for (let i = 0; i < 30; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 5.3), 1 + i % 2);
        const angle = seededRandom(seed + i * 8.7) * TAU;
        const distance = radius * (1.26 - life * 0.34);
        const fade = Math.sin(life * Math.PI);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        const moteColor = life > 0.62 ? color : magicColors[i % magicColors.length];
        drawGlowParticle(ctx, px, py, gridSize * (0.03 + i % 3 * 0.01), moteColor, alpha * fade * 0.9, secondaryColor);
    }
};

const renderDetectMagic = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#f8fafc';
    const auraColors = ['#f97316', '#60a5fa', '#a78bfa', '#22c55e', '#facc15', '#f472b6'];
    const scanAngle = cyclePhase(progress);

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.18);
    drawSegmentedRing(ctx, x, y, radius, scanAngle / 12, color, alpha * 0.34, 24, gridSize * 0.018);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const scanGradient = ctx.createLinearGradient(x, y, x + Math.cos(scanAngle) * radius, y + Math.sin(scanAngle) * radius);
    scanGradient.addColorStop(0, colorWithAlpha(secondaryColor, alpha * 0.56));
    scanGradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.strokeStyle = scanGradient;
    ctx.lineWidth = gridSize * 0.032;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(scanAngle) * radius, y + Math.sin(scanAngle) * radius);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
        const angle = seededRandom(seed + i * 7.4) * TAU;
        const distance = radius * (0.28 + seededRandom(seed + i * 3.6) * 0.58);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        const auraColor = auraColors[i];
        const flare = 0.5 + Math.sin(cyclePhase(progress, 2) + i * 1.7) * 0.35;
        drawGlowParticle(ctx, px, py, gridSize * (0.09 + flare * 0.03), auraColor, alpha * (0.48 + flare * 0.32), secondaryColor);
        drawSegmentedRing(ctx, px, py, gridSize * (0.18 + flare * 0.04), -scanAngle + i, auraColor, alpha * 0.5, 6, gridSize * 0.016);
    }
    ctx.restore();
};

const renderPassWithoutTrace = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#14532d';
    const secondaryColor = params.secondaryColor || '#94a3b8';

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const veil = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius);
    veil.addColorStop(0, colorWithAlpha('#020617', alpha * 0.3));
    veil.addColorStop(0.66, colorWithAlpha(color, alpha * 0.16));
    veil.addColorStop(1, colorWithAlpha('#020617', 0));
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let trail = 0; trail < 5; trail++) {
        const trailAngle = seededRandom(seed + trail * 11.3) * TAU;
        const startDistance = radius * (0.08 + seededRandom(seed + trail * 4.9) * 0.34);
        for (let step = 0; step < 5; step++) {
            const life = cycleLife(progress, trail * 0.17 + step * 0.11, 1);
            const distance = startDistance + step * gridSize * 0.42;
            const side = step % 2 ? 1 : -1;
            const px = x + Math.cos(trailAngle) * distance + Math.cos(trailAngle + Math.PI / 2) * side * gridSize * 0.09;
            const py = y + Math.sin(trailAngle) * distance + Math.sin(trailAngle + Math.PI / 2) * side * gridSize * 0.09;
            const footprintAlpha = alpha * Math.pow(1 - life, 2) * 0.46;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(trailAngle);
            ctx.fillStyle = colorWithAlpha(secondaryColor, footprintAlpha);
            ctx.beginPath();
            ctx.ellipse(0, 0, gridSize * 0.045, gridSize * 0.09, 0, 0, TAU);
            ctx.fill();
            ctx.restore();
        }
    }
    for (let i = 0; i < 24; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 6.8), 1);
        const angle = seededRandom(seed + i * 3.2) * TAU + cyclePhase(progress, i % 2 ? -1 : 1);
        const distance = radius * (0.28 + seededRandom(seed + i * 9.1) * 0.68);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * 0.03, i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.34, secondaryColor);
    }
    ctx.restore();
};

const renderGlyphOfWarding = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#f59e0b';
    const secondaryColor = params.secondaryColor || '#fef3c7';
    const pulse = 0.68 + Math.sin(cyclePhase(progress, 2)) * 0.18;

    drawSoftField(ctx, x, y, radius * 1.08, color, secondaryColor, alpha * 0.2);
    drawSegmentedRing(ctx, x, y, radius * 0.9, cyclePhase(progress, 0.125), secondaryColor, alpha * 0.46, 16, gridSize * 0.024);
    drawSegmentedRing(ctx, x, y, radius * 0.62, cyclePhase(progress, -0.2), color, alpha * 0.58, 10, gridSize * 0.024);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * pulse);
    ctx.lineWidth = gridSize * 0.026;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let point = 0; point < 12; point++) {
        const angle = -Math.PI / 2 + point / 12 * TAU;
        const pointRadius = radius * (point % 2 ? 0.32 : 0.68);
        const px = x + Math.cos(angle) * pointRadius;
        const py = y + Math.sin(angle) * pointRadius;
        if (point === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    drawGlowParticle(ctx, x, y, gridSize * 0.08, color, alpha * pulse, secondaryColor);
    for (let i = 0; i < 14; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 7.1), 1);
        const angle = seededRandom(seed + i * 3.4) * TAU;
        const distance = radius * (0.95 - life * 0.48);
        drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, gridSize * 0.026, i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.52, secondaryColor);
    }
    ctx.restore();
};

const renderMagicCircle = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#2563eb';
    const secondaryColor = params.secondaryColor || '#f8fafc';

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.14);
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 0.1), secondaryColor, alpha * 0.68, 20, gridSize * 0.032);
    drawSegmentedRing(ctx, x, y, radius * 0.82, cyclePhase(progress, -0.125), color, alpha * 0.54, 16, gridSize * 0.022);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = gridSize * 0.022;
    for (let rune = 0; rune < 12; rune++) {
        const angle = rune / 12 * TAU;
        const rx = x + Math.cos(angle) * radius * 0.9;
        const ry = y + Math.sin(angle) * radius * 0.9;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(angle + Math.PI / 2);
        ctx.strokeStyle = colorWithAlpha(rune % 3 ? color : secondaryColor, alpha * 0.66);
        ctx.beginPath();
        ctx.moveTo(-gridSize * 0.1, gridSize * 0.07);
        ctx.lineTo(0, -gridSize * 0.1);
        ctx.lineTo(gridSize * 0.1, gridSize * 0.07);
        ctx.moveTo(-gridSize * 0.065, gridSize * 0.015);
        ctx.lineTo(gridSize * 0.065, gridSize * 0.015);
        ctx.stroke();
        ctx.restore();
    }
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius: radius * 0.96, progress, color, secondaryColor, alpha: alpha * 0.62, seed, count: 18, gridSize });
};

const renderRopeTrick = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#7c3aed';
    const secondaryColor = params.secondaryColor || '#d8b4fe';
    const portalRadius = gridSize * 0.42;
    const breathe = 0.88 + Math.sin(cyclePhase(progress, 2)) * 0.08;

    drawSignatureTokenBase(ctx, x, y, portalRadius * 1.12, color, secondaryColor, alpha);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorWithAlpha('#020617', alpha * 0.84);
    ctx.beginPath();
    ctx.ellipse(x, y, portalRadius * 0.72 * breathe, portalRadius * 0.48 * breathe, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.82);
    ctx.lineWidth = gridSize * 0.035;
    ctx.beginPath();
    ctx.ellipse(x, y, portalRadius * 0.78 * breathe, portalRadius * 0.54 * breathe, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = colorWithAlpha('#d6a968', alpha * 0.78);
    ctx.lineWidth = gridSize * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let step = 0; step <= 26; step++) {
        const t = step / 26;
        const angle = t * TAU * 1.65;
        const coilRadius = gridSize * (0.06 + t * 0.3);
        const px = x + Math.cos(angle) * coilRadius;
        const py = y + portalRadius * 0.2 + Math.sin(angle) * coilRadius * 0.45 + t * gridSize * 0.32;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 5.9), 1);
        const angle = seededRandom(seed + i * 3.8) * TAU;
        const distance = portalRadius * (0.28 + seededRandom(seed + i * 9.2) * 0.72);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance * 0.55 - life * gridSize * 0.32;
        drawGlowParticle(ctx, px, py, gridSize * 0.028, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.58, secondaryColor);
    }
    ctx.restore();
};

const renderFaithfulHound = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#6366f1';
    const secondaryColor = params.secondaryColor || '#e0e7ff';
    const tokenRadius = gridSize * 0.46;
    const pulse = 0.78 + Math.sin(cyclePhase(progress, 2)) * 0.16;

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.08);
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 1 / 12), color, alpha * 0.24, 24, gridSize * 0.018);
    drawSignatureTokenBase(ctx, x, y, tokenRadius, color, secondaryColor, alpha * 0.86);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = colorWithAlpha(secondaryColor, alpha * 0.58 * pulse);
    const pads = [
        [-0.22, -0.18, 0.12],
        [-0.07, -0.3, 0.11],
        [0.1, -0.3, 0.11],
        [0.24, -0.16, 0.12]
    ];
    for (const [px, py, pr] of pads) {
        ctx.beginPath();
        ctx.ellipse(x + tokenRadius * px * 2, y + tokenRadius * py * 2, tokenRadius * pr * 1.4, tokenRadius * pr, 0, 0, TAU);
        ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x, y - tokenRadius * 0.12);
    ctx.bezierCurveTo(x + tokenRadius * 0.52, y - tokenRadius * 0.04, x + tokenRadius * 0.42, y + tokenRadius * 0.5, x, y + tokenRadius * 0.52);
    ctx.bezierCurveTo(x - tokenRadius * 0.42, y + tokenRadius * 0.5, x - tokenRadius * 0.52, y - tokenRadius * 0.04, x, y - tokenRadius * 0.12);
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < 18; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 6.6), 1 + i % 2);
        const angle = seededRandom(seed + i * 3.1) * TAU;
        const distance = tokenRadius * (0.46 + life * 0.8);
        drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, gridSize * 0.028, i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.48, secondaryColor);
    }
};

const renderDeathWard = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#facc15';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const radius = gridSize * 0.55;
    const heartbeat = 0.72 + Math.pow(Math.max(0, Math.sin(cyclePhase(progress, 2))), 5) * 0.28;

    drawSoftField(ctx, x, y, radius * 1.25, color, secondaryColor, alpha * 0.2);
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 0.125), color, alpha * 0.68, 16, gridSize * 0.032);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.74);
    ctx.lineWidth = gridSize * 0.03;
    for (let shield = 0; shield < 4; shield++) {
        const angle = shield / 4 * TAU;
        ctx.save();
        ctx.translate(x + Math.cos(angle) * radius * 0.55, y + Math.sin(angle) * radius * 0.55);
        ctx.rotate(angle + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-gridSize * 0.11, -gridSize * 0.08);
        ctx.lineTo(gridSize * 0.11, -gridSize * 0.08);
        ctx.lineTo(gridSize * 0.08, gridSize * 0.1);
        ctx.lineTo(0, gridSize * 0.17);
        ctx.lineTo(-gridSize * 0.08, gridSize * 0.1);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }
    drawGlowParticle(ctx, x, y, gridSize * 0.105 * heartbeat, color, alpha * 0.92, secondaryColor);
    drawGlowParticle(ctx, x, y, gridSize * 0.036, secondaryColor, alpha, secondaryColor);
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha: alpha * 0.64, seed, count: 12, inward: true, gridSize });
};

const renderStoneskin = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#78716c';
    const secondaryColor = params.secondaryColor || '#d6d3d1';
    const radius = gridSize * 0.54;

    drawSoftField(ctx, x, y, radius * 1.24, color, secondaryColor, alpha * 0.18);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineJoin = 'round';
    for (let plate = 0; plate < 7; plate++) {
        const angle = plate / 7 * TAU + cyclePhase(progress, 1 / 7);
        const px = x + Math.cos(angle) * radius * 0.78;
        const py = y + Math.sin(angle) * radius * 0.78;
        const plateRadius = gridSize * (0.09 + plate % 3 * 0.014);
        ctx.fillStyle = colorWithAlpha(plate % 2 ? color : '#57534e', alpha * 0.46);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.58);
        ctx.lineWidth = gridSize * 0.018;
        ctx.beginPath();
        for (let corner = 0; corner < 5; corner++) {
            const cornerAngle = corner / 5 * TAU + angle;
            const cx = px + Math.cos(cornerAngle) * plateRadius;
            const cy = py + Math.sin(cornerAngle) * plateRadius;
            if (corner === 0) ctx.moveTo(cx, cy);
            else ctx.lineTo(cx, cy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();

    for (let i = 0; i < 16; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 4.9), 1);
        const angle = seededRandom(seed + i * 7.6) * TAU;
        const distance = radius * (0.55 + life * 0.64);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance + life * gridSize * 0.18;
        drawGlowParticle(ctx, px, py, gridSize * 0.022, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.44, secondaryColor);
    }
};

const renderAlarm = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#dc2626';
    const secondaryColor = params.secondaryColor || '#fef3c7';
    const halfWidth = (params.width || 4) * gridSize / 2;
    const halfHeight = (params.height || 4) * gridSize / 2;
    const alert = Math.pow(Math.max(0, Math.sin(cyclePhase(progress))), 8);
    const perimeterPoint = (position) => {
        const t = ((position % 1) + 1) % 1;
        if (t < 0.25) return [x - halfWidth + t * 8 * halfWidth, y - halfHeight];
        if (t < 0.5) return [x + halfWidth, y - halfHeight + (t - 0.25) * 8 * halfHeight];
        if (t < 0.75) return [x + halfWidth - (t - 0.5) * 8 * halfWidth, y + halfHeight];
        return [x - halfWidth, y + halfHeight - (t - 0.75) * 8 * halfHeight];
    };

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorWithAlpha('#450a0a', alpha * (0.06 + alert * 0.06));
    ctx.fillRect(x - halfWidth, y - halfHeight, halfWidth * 2, halfHeight * 2);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let segment = 0; segment < 32; segment++) {
        const [px, py] = perimeterPoint(segment / 32 + progress / 16);
        drawGlowParticle(ctx, px, py, gridSize * 0.026, segment % 4 ? color : secondaryColor, alpha * (0.34 + alert * 0.46), secondaryColor);
    }
    for (let corner = 0; corner < 4; corner++) {
        const [px, py] = perimeterPoint(corner / 4);
        drawGlowParticle(ctx, px, py, gridSize * (0.06 + alert * 0.05), secondaryColor, alpha * (0.56 + alert * 0.38), secondaryColor);
        drawSpark(ctx, px, py, corner * Math.PI / 2 + Math.PI / 4, gridSize * (0.18 + alert * 0.2), color, alpha * alert * 0.8, gridSize * 0.022);
    }
    for (let i = 0; i < 12; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 5.4), 1);
        const [px, py] = perimeterPoint(seededRandom(seed + i * 8.6));
        drawGlowParticle(ctx, px, py - life * gridSize * 0.24, gridSize * 0.022, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.42, secondaryColor);
    }
    ctx.restore();
};

const renderArcaneLock = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#2563eb';
    const secondaryColor = params.secondaryColor || '#facc15';
    const tokenRadius = gridSize * 0.44;
    const pulse = 0.78 + Math.sin(cyclePhase(progress, 2)) * 0.14;

    drawSignatureTokenBase(ctx, x, y, tokenRadius, color, secondaryColor, alpha);
    drawSegmentedRing(ctx, x, y, tokenRadius * 1.08, cyclePhase(progress, 0.125), color, alpha * 0.48, 16, gridSize * 0.022);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.84);
    ctx.fillStyle = colorWithAlpha(color, alpha * 0.56);
    ctx.lineWidth = gridSize * 0.04;
    ctx.beginPath();
    ctx.arc(x, y - tokenRadius * 0.14, tokenRadius * 0.34 * pulse, Math.PI, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x - tokenRadius * 0.4, y - tokenRadius * 0.04, tokenRadius * 0.8, tokenRadius * 0.62, gridSize * 0.05);
    ctx.fill();
    ctx.stroke();
    drawGlowParticle(ctx, x, y + tokenRadius * 0.2, gridSize * 0.045, secondaryColor, alpha * 0.9, secondaryColor);
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius: tokenRadius * 1.08, progress, color, secondaryColor, alpha: alpha * 0.58, seed, count: 10, inward: true, gridSize });
};

const renderWardingBond = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const sx = toPixel(params.fromX ?? params.x ?? 0, gridSize, offsetX);
    const sy = toPixel(params.fromY ?? params.y ?? 0, gridSize, offsetY);
    const tx = toPixel(params.toX ?? params.x ?? 0, gridSize, offsetX);
    const ty = toPixel(params.toY ?? params.y ?? 0, gridSize, offsetY);
    const color = params.color || '#ef4444';
    const secondaryColor = params.secondaryColor || '#facc15';
    const dx = tx - sx;
    const dy = ty - sy;
    const distance = Math.hypot(dx, dy) || 1;
    const nx = -dy / distance;
    const ny = dx / distance;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.3);
    ctx.lineWidth = gridSize * 0.026;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    for (let lane = -1; lane <= 1; lane += 2) {
        for (let i = 0; i < 12; i++) {
            const forward = cycleLife(progress, i / 12, 1);
            const t = lane < 0 ? 1 - forward : forward;
            const wave = Math.sin(t * TAU * 2 + lane) * gridSize * 0.1 * lane;
            const px = sx + dx * t + nx * wave;
            const py = sy + dy * t + ny * wave;
            drawGlowParticle(ctx, px, py, gridSize * 0.04, lane < 0 ? color : secondaryColor, alpha * 0.74, secondaryColor);
        }
    }
    ctx.restore();
    drawSegmentedRing(ctx, sx, sy, gridSize * 0.48, cyclePhase(progress, 0.125), color, alpha * 0.62, 16, gridSize * 0.025);
    drawSegmentedRing(ctx, tx, ty, gridSize * 0.48, cyclePhase(progress, -0.125), secondaryColor, alpha * 0.68, 16, gridSize * 0.025);
};

const renderAid = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const color = params.color || '#facc15';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const targets = params.targets?.length ? params.targets.slice(0, 3) : [{ x: params.x ?? params.toX ?? 0, y: params.y ?? params.toY ?? 0 }];

    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const target = targets[targetIndex];
        const x = toPixel(target.x, gridSize, offsetX);
        const y = toPixel(target.y, gridSize, offsetY);
        const radius = gridSize * 0.48;
        const pulse = 0.74 + Math.sin(cyclePhase(progress, 2) + targetIndex * 1.7) * 0.16;
        drawSoftField(ctx, x, y, radius * 1.18, color, secondaryColor, alpha * 0.2);
        drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, targetIndex % 2 ? -0.125 : 0.125), color, alpha * 0.58, 16, gridSize * 0.024);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.72);
        ctx.lineWidth = gridSize * 0.026;
        for (let facet = 0; facet < 3; facet++) {
            const angle = facet / 3 * TAU - Math.PI / 2;
            const fx = x + Math.cos(angle) * radius * 0.58;
            const fy = y + Math.sin(angle) * radius * 0.58;
            ctx.beginPath();
            ctx.arc(fx, fy, gridSize * 0.075 * pulse, 0, TAU);
            ctx.stroke();
        }
        drawGlowParticle(ctx, x, y, gridSize * 0.05 * pulse, color, alpha * 0.72, secondaryColor);
        for (let mote = 0; mote < 6; mote++) {
            const life = cycleLife(progress, mote / 6 + targetIndex * 0.09, 1);
            const angle = mote / 6 * TAU + cyclePhase(progress, targetIndex % 2 ? -1 : 1);
            const distance = radius * (0.58 + mote % 2 * 0.18);
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance - life * gridSize * 0.18;
            drawGlowParticle(ctx, px, py, gridSize * 0.026, mote % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.48, secondaryColor);
        }
        ctx.restore();
    }
};

const renderDarkvision = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#6366f1';
    const secondaryColor = params.secondaryColor || '#c4b5fd';
    const radius = gridSize * 0.52;
    const scanAngle = cyclePhase(progress);
    const irisPulse = 0.82 + Math.sin(cyclePhase(progress, 2)) * 0.1;

    drawSoftField(ctx, x, y, radius * 1.25, color, secondaryColor, alpha * 0.16);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.72);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.76, radius * 0.42 * irisPulse, scanAngle * 0.5, 0, TAU);
    ctx.stroke();
    drawGlowParticle(ctx, x, y, gridSize * 0.095, color, alpha * 0.72, secondaryColor);
    drawGlowParticle(ctx, x + Math.cos(scanAngle) * gridSize * 0.025, y + Math.sin(scanAngle) * gridSize * 0.025, gridSize * 0.035, '#020617', alpha * 0.9, color);
    for (let i = 0; i < 12; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 4.3), 1);
        const angle = seededRandom(seed + i * 7.8) * TAU + scanAngle;
        const distance = radius * (0.55 + life * 0.65);
        drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, gridSize * 0.024, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.46, secondaryColor);
    }
    ctx.restore();
};

const renderWaterBreathing = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const color = params.color || '#0284c7';
    const secondaryColor = params.secondaryColor || '#bae6fd';
    const targets = params.targets?.length ? params.targets.slice(0, 10) : [{ x: params.x ?? params.toX ?? 0, y: params.y ?? params.toY ?? 0 }];

    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const target = targets[targetIndex];
        const x = toPixel(target.x, gridSize, offsetX);
        const y = toPixel(target.y, gridSize, offsetY);
        const radius = gridSize * 0.5;
        drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, targetIndex % 2 ? -0.125 : 0.125), color, alpha * 0.46, 16, gridSize * 0.022);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.62);
        ctx.lineWidth = gridSize * 0.02;
        for (let gill = -1; gill <= 1; gill += 2) {
            for (let line = 0; line < 3; line++) {
                ctx.beginPath();
                ctx.arc(x + gill * radius * 0.35, y + (line - 1) * gridSize * 0.08, gridSize * 0.09, gill < 0 ? -0.8 : Math.PI - 0.8, gill < 0 ? 0.8 : Math.PI + 0.8);
                ctx.stroke();
            }
        }
        for (let bubble = 0; bubble < 8; bubble++) {
            const life = cycleLife(progress, bubble / 8 + targetIndex * 0.07, 1);
            const side = bubble % 2 ? -1 : 1;
            const px = x + side * radius * (0.25 + bubble % 3 * 0.12) + Math.sin(life * TAU + bubble) * gridSize * 0.05;
            const py = y + radius * 0.48 - life * radius * 1.4;
            ctx.strokeStyle = colorWithAlpha(bubble % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.54);
            ctx.lineWidth = gridSize * 0.014;
            ctx.beginPath();
            ctx.arc(px, py, gridSize * (0.025 + bubble % 3 * 0.009), 0, TAU);
            ctx.stroke();
        }
        ctx.restore();
    }
};

const renderBeaconOfHope = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const color = params.color || '#facc15';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const targets = params.targets?.length ? params.targets.slice(0, 16) : [{ x: params.x ?? params.toX ?? 0, y: params.y ?? params.toY ?? 0 }];

    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const target = targets[targetIndex];
        const x = toPixel(target.x, gridSize, offsetX);
        const y = toPixel(target.y, gridSize, offsetY);
        const radius = gridSize * 0.5;
        const pulse = 0.76 + Math.sin(cyclePhase(progress, 2) + targetIndex) * 0.16;
        drawSoftField(ctx, x, y, radius * 1.32, color, secondaryColor, alpha * 0.22);
        drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, targetIndex % 2 ? -0.125 : 0.125), secondaryColor, alpha * 0.58, 16, gridSize * 0.022);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let ray = 0; ray < 6; ray++) {
            const angle = ray / 6 * TAU + cyclePhase(progress, 1 / 6);
            const inner = radius * 0.44;
            drawSpark(ctx, x + Math.cos(angle) * inner, y + Math.sin(angle) * inner, angle, radius * 0.3 * pulse, ray % 2 ? color : secondaryColor, alpha * 0.58, gridSize * 0.02);
        }
        for (let mote = 0; mote < 4; mote++) {
            const life = cycleLife(progress, mote / 4 + targetIndex * 0.07, 1);
            const px = x + (mote % 2 ? -1 : 1) * radius * (0.18 + mote * 0.08);
            const py = y + radius * 0.32 - life * radius * 1.3;
            drawGlowParticle(ctx, px, py, gridSize * 0.026, mote % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.54, secondaryColor);
        }
        drawGlowParticle(ctx, x, y, gridSize * 0.06 * pulse, color, alpha * 0.82, secondaryColor);
        ctx.restore();
    }
};

const renderCrusadersMantle = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#f59e0b';
    const secondaryColor = params.secondaryColor || '#fff7ed';
    const targets = params.targets?.slice(0, 12) || [];

    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.12);
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 1 / 12), secondaryColor, alpha * 0.4, 24, gridSize * 0.024);
    drawSegmentedRing(ctx, x, y, radius * 0.92, cyclePhase(progress, -0.125), color, alpha * 0.34, 16, gridSize * 0.018);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let weapon = 0; weapon < 16; weapon++) {
        const angle = weapon / 16 * TAU + cyclePhase(progress, weapon % 2 ? -1 : 1);
        const wx = x + Math.cos(angle) * radius * 0.84;
        const wy = y + Math.sin(angle) * radius * 0.84;
        drawSpark(ctx, wx, wy, angle + Math.PI / 2, gridSize * (0.16 + weapon % 3 * 0.04), weapon % 4 ? color : secondaryColor, alpha * 0.52, gridSize * 0.022);
    }
    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const tx = toPixel(targets[targetIndex].x, gridSize, offsetX);
        const ty = toPixel(targets[targetIndex].y, gridSize, offsetY);
        const slashAngle = cyclePhase(progress, targetIndex % 2 ? -1 : 1) + targetIndex;
        drawSpark(ctx, tx, ty, slashAngle, gridSize * 0.32, targetIndex % 2 ? color : secondaryColor, alpha * 0.7, gridSize * 0.035);
        drawGlowParticle(ctx, tx, ty, gridSize * 0.04, color, alpha * 0.56, secondaryColor);
    }
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius: radius * 0.96, progress, color, secondaryColor, alpha: alpha * 0.44, seed, count: 24, gridSize });
};

const renderProtectionFromOutsiders = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#2563eb';
    const secondaryColor = params.secondaryColor || '#f8fafc';
    const outsiderColors = ['#a78bfa', '#facc15', '#38bdf8', '#22c55e', '#ef4444', '#94a3b8'];
    const radius = gridSize * 0.54;

    drawSoftField(ctx, x, y, radius * 1.28, color, secondaryColor, alpha * 0.18);
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 0.125), secondaryColor, alpha * 0.7, 16, gridSize * 0.03);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let type = 0; type < 6; type++) {
        const angle = type / 6 * TAU + cyclePhase(progress, 1 / 6);
        const pulse = 0.5 + Math.sin(cyclePhase(progress, 2) + type) * 0.18;
        const distance = radius * (0.76 + pulse * 0.3);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * 0.038, outsiderColors[type], alpha * 0.66, secondaryColor);
        drawSpark(ctx, px, py, angle, gridSize * 0.16, outsiderColors[type], alpha * 0.52, gridSize * 0.018);
    }
    ctx.restore();
    drawOrbitMotes(ctx, { x, y, radius, progress, color, secondaryColor, alpha: alpha * 0.5, seed, count: 10, inward: false, gridSize });
};

const renderFreedomOfMovement = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#22c55e';
    const secondaryColor = params.secondaryColor || '#e0f2fe';
    const radius = gridSize * 0.56;

    drawSoftField(ctx, x, y, radius * 1.3, color, secondaryColor, alpha * 0.16);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.68);
    ctx.lineWidth = gridSize * 0.035;
    for (let link = 0; link < 4; link++) {
        const angle = link / 4 * TAU + cyclePhase(progress, 0.25);
        const lx = x + Math.cos(angle) * radius * 0.66;
        const ly = y + Math.sin(angle) * radius * 0.66;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.arc(-gridSize * 0.055, 0, gridSize * 0.11, -1.08, 1.08);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gridSize * 0.12, 0, gridSize * 0.11, Math.PI - 1.08, Math.PI + 1.08);
        ctx.stroke();
        ctx.restore();
    }
    for (let i = 0; i < 18; i++) {
        const life = cycleLife(progress, seededRandom(seed + i * 4.6), 1 + i % 2);
        const angle = seededRandom(seed + i * 8.1) * TAU;
        const distance = radius * (0.35 + life * 1.02);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, gridSize * 0.028, i % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.58, secondaryColor);
        if (i % 4 === 0) drawSpark(ctx, px, py, angle, gridSize * 0.18, secondaryColor, alpha * Math.sin(life * Math.PI) * 0.5, gridSize * 0.018);
    }
    ctx.restore();
};

const renderWaterWalk = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const color = params.color || '#0284c7';
    const secondaryColor = params.secondaryColor || '#e0f2fe';
    const targets = params.targets?.length ? params.targets.slice(0, 10) : [{ x: params.x ?? params.toX ?? 0, y: params.y ?? params.toY ?? 0 }];

    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const target = targets[targetIndex];
        const x = toPixel(target.x, gridSize, offsetX);
        const y = toPixel(target.y, gridSize, offsetY);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let ripple = 0; ripple < 3; ripple++) {
            const life = cycleLife(progress, ripple / 3 + targetIndex * 0.08, 1);
            ctx.strokeStyle = colorWithAlpha(ripple % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.48);
            ctx.lineWidth = gridSize * 0.018;
            ctx.beginPath();
            ctx.ellipse(x, y + gridSize * 0.18, gridSize * (0.18 + life * 0.32), gridSize * (0.08 + life * 0.12), 0, 0, TAU);
            ctx.stroke();
        }
        for (let step = 0; step < 2; step++) {
            const side = step ? 1 : -1;
            const bob = Math.sin(cyclePhase(progress, 2) + targetIndex + step) * gridSize * 0.025;
            drawGlowParticle(ctx, x + side * gridSize * 0.13, y + gridSize * 0.2 + bob, gridSize * 0.032, step ? color : secondaryColor, alpha * 0.58, secondaryColor);
        }
        ctx.restore();
    }
};

const renderLocateObject = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const x = toPixel(params.x ?? params.fromX ?? 0, gridSize, offsetX);
    const y = toPixel(params.y ?? params.fromY ?? 0, gridSize, offsetY);
    const targetX = toPixel(params.toX ?? (params.x ?? 0) + 1, gridSize, offsetX);
    const targetY = toPixel(params.toY ?? params.y ?? 0, gridSize, offsetY);
    const color = params.color || '#38bdf8';
    const secondaryColor = params.secondaryColor || '#facc15';
    const angle = Math.atan2(targetY - y, targetX - x);
    const radius = gridSize * 0.58;
    const arrowLength = gridSize * 2.3;

    drawSoftField(ctx, x, y, radius * 1.35, color, secondaryColor, alpha * 0.16);
    drawSegmentedRing(ctx, x, y, radius, cyclePhase(progress, 0.125), color, alpha * 0.6, 16, gridSize * 0.024);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.76);
    ctx.fillStyle = colorWithAlpha(secondaryColor, alpha * 0.82);
    ctx.lineWidth = gridSize * 0.028;
    ctx.beginPath();
    ctx.moveTo(radius * 0.28, 0);
    ctx.lineTo(arrowLength, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowLength, 0);
    ctx.lineTo(arrowLength - gridSize * 0.3, -gridSize * 0.16);
    ctx.lineTo(arrowLength - gridSize * 0.3, gridSize * 0.16);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 10; i++) {
        const life = cycleLife(progress, i / 10, 1);
        drawGlowParticle(ctx, radius * 0.4 + life * (arrowLength - radius * 0.48), Math.sin(life * TAU * 2 + i) * gridSize * 0.05, gridSize * 0.026, i % 3 ? color : secondaryColor, alpha * 0.56, secondaryColor);
    }
    ctx.restore();
};

const renderBurst = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const { x, y, radius, seed } = getGeometry(params, gridSize, offsetX, offsetY);
    const color = params.color || '#ef4444';
    const secondaryColor = params.secondaryColor || '#fde68a';
    const burst = params.persistent ? (progress % 0.7) / 0.7 : clamp01((progress - 0.2) / 0.72);
    drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha);
    drawParticleBurst(ctx, { x, y, progress: burst, count: 38, radius, color, secondaryColor, seed, size: gridSize * 0.075, alpha });
    drawSegmentedRing(ctx, x, y, radius * (0.18 + burst * 0.76), progress, secondaryColor, alpha * (1 - burst) * 0.8, 14, gridSize * 0.035);
};

const renderWall = (ctx, params, progress, gridSize, offsetX, offsetY, alpha) => {
    const color = params.color || '#8b5cf6';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const centerX = params.x ?? params.toX ?? 0;
    const centerY = params.y ?? params.toY ?? 0;
    const length = params.length || params.width || 10;
    const angle = params.angle ?? 0;
    const halfX = Math.cos(angle) * length / 2;
    const halfY = Math.sin(angle) * length / 2;
    const fromX = toPixel(params.fromX ?? centerX - halfX, gridSize, offsetX);
    const fromY = toPixel(params.fromY ?? centerY - halfY, gridSize, offsetY);
    const toX = toPixel(params.toX ?? centerX + halfX, gridSize, offsetX);
    const toY = toPixel(params.toY ?? centerY + halfY, gridSize, offsetY);
    const reveal = params.persistent ? 1 : clamp01(progress / 0.45);
    const endX = fromX + (toX - fromX) * reveal;
    const endY = fromY + (toY - fromY) * reveal;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const lineLength = Math.hypot(dx, dy) || 1;
    const nx = -dy / lineLength;
    const ny = dx / lineLength;
    const thickness = Math.max(gridSize * 0.18, (params.thickness || 0.35) * gridSize);
    const colors = params.style === 'prismatic'
        ? ['#ef4444', '#f97316', '#fde047', '#22c55e', '#38bdf8', '#6366f1', '#d946ef']
        : [color, secondaryColor];

    if (params.style === 'water') {
        const halfThickness = thickness / 2;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        const waterGradient = ctx.createLinearGradient(
            fromX + nx * halfThickness,
            fromY + ny * halfThickness,
            fromX - nx * halfThickness,
            fromY - ny * halfThickness
        );
        waterGradient.addColorStop(0, colorWithAlpha('#075985', alpha * 0.34));
        waterGradient.addColorStop(0.42, colorWithAlpha(color, alpha * 0.42));
        waterGradient.addColorStop(0.72, colorWithAlpha('#38bdf8', alpha * 0.36));
        waterGradient.addColorStop(1, colorWithAlpha(secondaryColor, alpha * 0.24));
        ctx.fillStyle = waterGradient;
        ctx.beginPath();
        ctx.moveTo(fromX + nx * halfThickness, fromY + ny * halfThickness);
        ctx.lineTo(endX + nx * halfThickness, endY + ny * halfThickness);
        ctx.lineTo(endX - nx * halfThickness, endY - ny * halfThickness);
        ctx.lineTo(fromX - nx * halfThickness, fromY - ny * halfThickness);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        for (let lane = 0; lane < 9; lane++) {
            const laneOffset = (lane / 8 - 0.5) * thickness * 0.86;
            ctx.strokeStyle = colorWithAlpha(lane % 3 === 0 ? secondaryColor : '#38bdf8', alpha * (lane % 3 === 0 ? 0.62 : 0.34));
            ctx.lineWidth = gridSize * (lane % 3 === 0 ? 0.055 : 0.032);
            ctx.beginPath();
            for (let step = 0; step <= 36; step++) {
                const t = step / 36 * reveal;
                const wave = Math.sin(t * Math.PI * 8 + progress * TAU * 2 + lane * 0.7) * gridSize * (0.09 + lane % 2 * 0.05);
                const px = fromX + dx * t + nx * (laneOffset + wave);
                const py = fromY + dy * t + ny * (laneOffset + wave);
                if (step === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
        }
    } else {
        const particleWall = ['blades', 'frost', 'thorns', 'wind'].includes(params.style);
        for (let band = 0; band < colors.length; band++) {
            const offset = (band - (colors.length - 1) / 2) * (params.style === 'prismatic' ? thickness * 0.42 : thickness * 0.6);
            ctx.strokeStyle = colorWithAlpha(colors[band], alpha * (particleWall ? 0.2 : params.style === 'stone' ? 0.62 : 0.72));
            ctx.lineWidth = params.style === 'prismatic' ? thickness * 0.46 : particleWall ? thickness * 0.18 : thickness;
            ctx.beginPath();
            ctx.moveTo(fromX + nx * offset, fromY + ny * offset);
            ctx.lineTo(endX + nx * offset, endY + ny * offset);
            ctx.stroke();
        }
    }

    const seed = stringSeed(params.spellName || params.style || 'wall');
    const motes = params.style === 'stone' ? 28 : params.style === 'water' ? 64 : params.style === 'blades' ? 58 : 42;
    for (let i = 0; i < motes; i++) {
        const t = seededRandom(seed + i * 4.8) * reveal;
        const side = (seededRandom(seed + i * 7.3) - 0.5) * thickness * (params.style === 'water' ? 0.88 : 2.5);
        const wave = params.style === 'water' ? Math.sin(cyclePhase(progress, 2) + i) * gridSize * 0.22 : 0;
        const px = fromX + dx * t + nx * (side + wave);
        const py = fromY + dy * t + ny * (side + wave);
        const moteColor = colors[i % colors.length];
        if (params.style === 'stone') drawSpark(ctx, px, py, angle + seededRandom(seed + i) * TAU, gridSize * 0.13, moteColor, alpha * 0.42, gridSize * 0.028);
        else if (params.style === 'blades') {
            const bladeAngle = progress * TAU * 4 + i * 1.17;
            drawSpark(ctx, px, py, bladeAngle, gridSize * (0.22 + seededRandom(seed + i * 9.2) * 0.22), moteColor, alpha * 0.78, gridSize * 0.038);
            drawGlowParticle(ctx, px, py, gridSize * 0.045, moteColor, alpha * 0.5, secondaryColor);
        } else if (params.style === 'frost') {
            drawSpark(ctx, px, py, angle + (seededRandom(seed + i) - 0.5) * 1.2, gridSize * 0.28, secondaryColor, alpha * 0.68, gridSize * 0.028);
        } else if (params.style === 'thorns') {
            drawSpark(ctx, px, py, angle + Math.PI / 2 + (seededRandom(seed + i) - 0.5), gridSize * 0.24, i % 3 ? color : secondaryColor, alpha * 0.66, gridSize * 0.03);
        } else if (params.style === 'wind') {
            drawSpark(ctx, px, py, angle + Math.sin(progress * TAU + i) * 0.24, gridSize * 0.36, secondaryColor, alpha * 0.5, gridSize * 0.022);
        }
        else drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(seed + i * 9.2) * 0.06), moteColor, alpha * 0.58, secondaryColor);
    }
};

const BESPOKE_SIGNATURE_RENDERERS = {
    'Fog Cloud': renderFogCloud,
    'Hellish Rebuke': renderHellishRebuke,
    'Flaming Sphere': renderFlamingSphere,
    'Invisibility': renderInvisibility,
    'Greater Invisibility': renderInvisibility,
    'Spike Growth': renderSpikeGrowth,
    "Leomund's Tiny Hut": renderTinyHut,
    'Arcane Eye': renderArcaneEye,
    'Guardian of Faith': renderGuardianOfFaith,
    "Hunter's Mark": renderHuntersMark,
    'Hex': renderHexMark,
    'Fly': renderFly,
    'Animate Objects': renderAnimateObjects,
    'Heat Metal': renderHeatMetal,
    'Blink': renderBlink,
    'Silence': renderSilence,
    'Antimagic Field': renderAntimagicField,
    'Detect Magic': renderDetectMagic,
    'Pass without Trace': renderPassWithoutTrace,
    'Glyph of Warding': renderGlyphOfWarding,
    'Magic Circle': renderMagicCircle,
    'Rope Trick': renderRopeTrick,
    "Mordenkainen's Faithful Hound": renderFaithfulHound,
    'Death Ward': renderDeathWard,
    'Stoneskin': renderStoneskin,
    'Alarm': renderAlarm,
    'Arcane Lock': renderArcaneLock,
    'Warding Bond': renderWardingBond,
    'Aid': renderAid,
    'Darkvision': renderDarkvision,
    'Water Breathing': renderWaterBreathing,
    'Beacon of Hope': renderBeaconOfHope,
    "Crusader's Mantle": renderCrusadersMantle,
    'Protection from Evil and Good': renderProtectionFromOutsiders,
    'Freedom of Movement': renderFreedomOfMovement,
    'Water Walk': renderWaterWalk,
    'Locate Object': renderLocateObject
};

export const renderSpellSignature = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1 && !params.persistent) return;
    const alpha = getAlpha(params, clamp01(progress));
    if (alpha <= 0) return;

    const color = params.color || params.colorConfig?.primary || '#8b5cf6';
    const secondaryColor = params.secondaryColor || params.colorConfig?.secondary || '#ffffff';
    const resolved = { ...params, color, secondaryColor };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (renderLowLevelSpellEffect(ctx, resolved, progress, gridSize, offsetX, offsetY)) {
        ctx.restore();
        return;
    }

    const tokenBoundOnly = [
        'Invisibility',
        'Greater Invisibility',
        "Hunter's Mark",
        'Hex',
        'Fly',
        'Heat Metal',
        'Death Ward',
        'Stoneskin',
        'Warding Bond',
        'Darkvision',
        'Protection from Evil and Good',
        'Freedom of Movement'
    ].includes(params.spellName);
    if (!tokenBoundOnly) {
        drawCastLink(ctx, resolved, progress, gridSize, offsetX, offsetY, color, secondaryColor, alpha);
    }

    const bespokeRenderer = BESPOKE_SIGNATURE_RENDERERS[params.spellName];
    if (bespokeRenderer) {
        bespokeRenderer(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha);
    } else {
        switch (params.variant) {
            case 'ward': renderWard(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'divination': renderDivination(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'enchantment': renderEnchantment(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'illusion': renderIllusion(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'curse': renderCurse(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'weather': renderWeather(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'summon': renderSummon(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'nature': renderNature(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'weapon': renderWeapon(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'portal': renderPortal(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'gravity': renderGravity(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'earth': renderEarth(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'water': renderWater(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'radiance': renderRadiance(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'revival': renderRevival(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'cosmic': renderCosmic(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'orb': renderOrb(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            case 'wall': renderWall(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
            default: renderBurst(ctx, resolved, progress, gridSize, offsetX, offsetY, alpha); break;
        }
    }
    ctx.restore();
};
