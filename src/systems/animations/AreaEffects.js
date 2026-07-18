import { colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

export const renderSpellCone = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const originX = params.x ?? params.fromX ?? 0;
    const originY = params.y ?? params.fromY ?? 0;
    const angle = params.angle ?? (
        params.toX !== undefined && params.toY !== undefined
            ? Math.atan2(params.toY - originY, params.toX - originX)
            : 0
    );
    const x = originX * gridSize + offsetX;
    const y = originY * gridSize + offsetY;
    const radius = (params.length || params.radius || 5) * gridSize;
    const opacity = 1 - progress;
    const variant = params.variant || 'arcane';
    const color = params.color || '#ff0000';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const spread = Math.PI / 3;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    if (variant === 'frost') {
        gradient.addColorStop(0, `rgba(255, 255, 255, ${opacity * 0.82})`);
        gradient.addColorStop(0.42, `rgba(210, 250, 255, ${opacity * 0.55})`);
        gradient.addColorStop(1, 'rgba(210, 250, 255, 0)');
    } else if (variant === 'flame') {
        gradient.addColorStop(0, `rgba(255, 245, 185, ${opacity * 0.8})`);
        gradient.addColorStop(0.35, `rgba(255, 150, 20, ${opacity * 0.58})`);
        gradient.addColorStop(1, 'rgba(255, 40, 0, 0)');
    } else {
        gradient.addColorStop(0, `${color}cc`);
        gradient.addColorStop(1, `${color}00`);
    }

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, -spread / 2, spread / 2);
    ctx.closePath();
    ctx.fill();

    if (variant === 'flame') {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 18; i++) {
            const lane = -spread / 2 + (i / 17) * spread;
            const wave = Math.sin(progress * 11 + i * 1.7) * 0.08;
            const length = radius * (0.36 + progress * 0.64) * (0.78 + Math.sin(i * 4.1) * 0.18);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(
                Math.cos(lane + wave) * length * 0.48,
                Math.sin(lane + wave) * length * 0.48,
                Math.cos(lane + wave * 1.7) * length,
                Math.sin(lane + wave * 1.7) * length
            );
            ctx.strokeStyle = i % 3 === 0
                ? `rgba(255, 245, 180, ${opacity * 0.48})`
                : `rgba(255, 90, 0, ${opacity * 0.36})`;
            ctx.lineWidth = gridSize * (0.06 + (i % 4) * 0.015);
            ctx.lineCap = 'round';
            ctx.stroke();
        }

        for (let i = 0; i < 54; i++) {
            const lane = -spread / 2 + seededRandom(i + 4.2) * spread;
            const life = (progress * 1.35 + seededRandom(i + 9.1) * 0.35) % 1;
            const reach = radius * life * (0.62 + seededRandom(i + 13.7) * 0.42);
            const lift = Math.sin(life * Math.PI) * gridSize * 0.22;
            const px = Math.cos(lane) * reach;
            const py = Math.sin(lane) * reach - lift;
            const emberAlpha = opacity * (1 - life) * 0.72;
            const emberSize = gridSize * (0.07 + seededRandom(i + 2.3) * 0.08);

            drawGlowParticle(ctx, px, py, emberSize * 3.2, secondaryColor, emberAlpha * 0.8, '#fff4bb');
            drawSpark(ctx, px, py, lane, gridSize * (0.18 + seededRandom(i + 17.5) * 0.28), secondaryColor, emberAlpha, 1.6);
        }
    }

    if (variant === 'frost') {
        ctx.strokeStyle = `rgba(240, 255, 255, ${opacity * 0.62})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 20; i++) {
            const lane = -spread / 2 + (i / 19) * spread;
            const start = radius * progress * (0.12 + (i % 5) * 0.03);
            const end = radius * (0.32 + progress * 0.68) * (0.72 + Math.sin(i * 2.8) * 0.18);
            ctx.beginPath();
            ctx.moveTo(Math.cos(lane) * start, Math.sin(lane) * start);
            ctx.lineTo(Math.cos(lane + Math.sin(i) * 0.05) * end, Math.sin(lane + Math.sin(i) * 0.05) * end);
            ctx.stroke();

            ctx.fillStyle = secondaryColor;
            ctx.globalAlpha = opacity * 0.45;
            ctx.beginPath();
            ctx.arc(Math.cos(lane) * end, Math.sin(lane) * end, 2 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 64; i++) {
            const lane = -spread / 2 + seededRandom(i + 31.4) * spread;
            const life = (progress * 1.12 + seededRandom(i + 28.8) * 0.42) % 1;
            const reach = radius * life * (0.5 + seededRandom(i + 36.2) * 0.55);
            const sideDrift = Math.sin(progress * 8 + i) * gridSize * 0.08;
            const px = Math.cos(lane) * reach + Math.cos(lane + Math.PI / 2) * sideDrift;
            const py = Math.sin(lane) * reach + Math.sin(lane + Math.PI / 2) * sideDrift;
            const shardAlpha = opacity * (1 - life) * 0.68;

            ctx.fillStyle = colorWithAlpha(i % 4 === 0 ? '#ffffff' : secondaryColor, shardAlpha);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(lane + seededRandom(i + 41.6) * 0.8);
            ctx.beginPath();
            ctx.moveTo(gridSize * 0.11, 0);
            ctx.lineTo(-gridSize * 0.05, gridSize * 0.035);
            ctx.lineTo(-gridSize * 0.025, 0);
            ctx.lineTo(-gridSize * 0.05, -gridSize * 0.035);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }

    ctx.restore();
};

export const renderGlitterBurst = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 2) * gridSize;
    const angle = params.angle ?? -0.25;
    const spread = params.spread ?? Math.PI * 0.72;
    const fade = Math.max(0, 1 - progress);
    const reveal = Math.min(1, progress / 0.22);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const coneGrad = ctx.createRadialGradient(x, y, 0, x, y, radius * reveal);
    coneGrad.addColorStop(0, colorWithAlpha('#ffffff', fade * 0.42));
    coneGrad.addColorStop(0.48, colorWithAlpha(params.color || '#ff4fd8', fade * 0.2));
    coneGrad.addColorStop(1, colorWithAlpha(params.secondaryColor || '#ffe66d', 0));

    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius * reveal, angle - spread / 2, angle + spread / 2);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 90; i++) {
        const lane = angle - spread / 2 + seededRandom(i + 604.1) * spread;
        const life = (progress * 1.15 + seededRandom(i + 610.9) * 0.28) % 1;
        const dist = radius * life * (0.35 + seededRandom(i + 617.4) * 0.78);
        const flutter = Math.sin(progress * 10 + i) * gridSize * 0.08;
        const px = x + Math.cos(lane) * dist + Math.cos(lane + Math.PI / 2) * flutter;
        const py = y + Math.sin(lane) * dist + Math.sin(lane + Math.PI / 2) * flutter;
        const hue = Math.floor(seededRandom(i + 623.8) * 360);
        const color = `hsl(${hue}, 100%, 68%)`;
        const alpha = fade * Math.sin(life * Math.PI) * 0.82;

        drawGlowParticle(ctx, px, py, gridSize * (0.045 + seededRandom(i + 630.2) * 0.07), color, alpha, '#ffffff');

        if (i % 5 === 0) {
            drawSpark(ctx, px, py, lane, gridSize * (0.16 + seededRandom(i + 637.5) * 0.28), color, alpha * 0.62, 1.2);
        }
    }

    ctx.restore();
};

export const renderShockwave = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = (params.radius || 1.5) * gridSize;
    const currentRadius = maxRadius * Math.pow(progress, 0.72);
    const opacity = 1 - progress;
    const color = params.color || '#c4b5fd';
    const secondaryColor = params.secondaryColor || '#ffffff';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < 3; i++) {
        const local = Math.max(0, Math.min(1, (progress - i * 0.11) / 0.78));
        if (local <= 0) continue;
        const ringRadius = maxRadius * Math.pow(local, 0.68);
        const ringAlpha = opacity * (1 - local) * (0.8 - i * 0.16);

        ctx.strokeStyle = colorWithAlpha(i === 0 ? secondaryColor : color, ringAlpha);
        ctx.lineWidth = gridSize * (0.14 - i * 0.025);
        ctx.beginPath();
        ctx.rect(x - ringRadius, y - ringRadius, ringRadius * 2, ringRadius * 2);
        ctx.stroke();
    }

    const pulse = ctx.createRadialGradient(x, y, currentRadius * 0.15, x, y, currentRadius);
    pulse.addColorStop(0, colorWithAlpha(secondaryColor, opacity * 0.42));
    pulse.addColorStop(0.44, colorWithAlpha(color, opacity * 0.18));
    pulse.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = pulse;
    ctx.fillRect(x - currentRadius, y - currentRadius, currentRadius * 2, currentRadius * 2);

    const gusts = 30;
    for (let i = 0; i < gusts; i++) {
        const seed = i * 12.9 + 681.7;
        const side = Math.floor(seededRandom(seed) * 4);
        const lane = seededRandom(seed + 2.2) * 2 - 1;
        const push = Math.pow(progress, 0.58) * maxRadius * (0.35 + seededRandom(seed + 4.8) * 0.85);
        const jitter = (seededRandom(seed + 6.3) - 0.5) * gridSize * 0.16;
        let px = x;
        let py = y;
        let angle = 0;

        if (side === 0) {
            px = x + lane * currentRadius;
            py = y - push + jitter;
            angle = -Math.PI / 2;
        } else if (side === 1) {
            px = x + push + jitter;
            py = y + lane * currentRadius;
            angle = 0;
        } else if (side === 2) {
            px = x + lane * currentRadius;
            py = y + push + jitter;
            angle = Math.PI / 2;
        } else {
            px = x - push + jitter;
            py = y + lane * currentRadius;
            angle = Math.PI;
        }

        const alpha = opacity * (0.18 + seededRandom(seed + 8.1) * 0.34);
        drawSpark(ctx, px, py, angle, gridSize * (0.16 + seededRandom(seed + 10.4) * 0.32), secondaryColor, alpha, gridSize * 0.012);
        if (i % 3 === 0) {
            drawGlowParticle(ctx, px, py, gridSize * 0.03, color, alpha * 0.7, secondaryColor);
        }
    }

    drawParticleBurst(ctx, {
        x,
        y,
        progress,
        count: 24,
        radius: maxRadius * 1.08,
        color,
        secondaryColor,
        seed: 680,
        size: gridSize * 0.036,
        stretch: 0.76,
        alpha: 0.58
    });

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
    const radiusPixels = (params.radius || 12) * gridSize;
    const color = params.color || '#ffd700';
    const secondaryColor = params.secondaryColor || '#ffffaa';
    const reveal = Math.pow(Math.min(1, progress / 0.82), 0.5);
    const opacity = progress < 0.1 ? progress / 0.1 : Math.max(0, (1 - progress) / 0.22);
    const pulse = Math.sin(progress * Math.PI);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const wash = ctx.createRadialGradient(x, y, 0, x, y, radiusPixels * reveal);
    wash.addColorStop(0, colorWithAlpha('#ffffff', opacity * 0.34));
    wash.addColorStop(0.28, colorWithAlpha(secondaryColor, opacity * 0.22));
    wash.addColorStop(0.68, colorWithAlpha(color, opacity * 0.1));
    wash.addColorStop(1, colorWithAlpha(color, 0));

    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(x, y, radiusPixels * reveal, 0, Math.PI * 2);
    ctx.fill();

    for (let ring = 0; ring < 5; ring++) {
        const local = Math.min(1, Math.max(0, (progress - ring * 0.055) / 0.72));
        if (local <= 0 || local >= 1) continue;
        ctx.strokeStyle = colorWithAlpha(ring === 0 ? '#ffffff' : secondaryColor, opacity * (1 - local) * (0.48 - ring * 0.055));
        ctx.lineWidth = gridSize * (0.075 - ring * 0.01);
        ctx.beginPath();
        ctx.arc(x, y, radiusPixels * Math.pow(local, 0.54), 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 220; i++) {
        const seed = i * 7.91 + 1200.4;
        const launch = seededRandom(seed + 1.3) * 0.16;
        const life = Math.min(1, Math.max(0, (progress - launch) / (0.86 - launch)));
        if (life <= 0) continue;
        const angle = seededRandom(seed + 3.9) * Math.PI * 2 + Math.sin(progress * 2.5 + i) * 0.06;
        const lane = radiusPixels * Math.pow(life, 0.5) * (0.2 + seededRandom(seed + 5.5) * 0.86);
        const shell = Math.sin(life * Math.PI);
        const jitter = (seededRandom(seed + 7.1) - 0.5) * gridSize * 0.7 * (1 - life);
        const px = x + Math.cos(angle) * lane + Math.cos(angle + Math.PI / 2) * jitter;
        const py = y + Math.sin(angle) * lane * 0.86 + Math.sin(angle + Math.PI / 2) * jitter * 0.48;
        const size = gridSize * (0.023 + seededRandom(seed + 8.8) * 0.07) * (0.65 + pulse * 0.85);
        const alpha = opacity * shell * (0.2 + seededRandom(seed + 10.2) * 0.58);
        const particleColor = i % 9 === 0 ? '#ffffff' : (i % 3 === 0 ? secondaryColor : color);

        drawGlowParticle(ctx, px, py, size * 2.4, particleColor, alpha, '#ffffff');
        if (i % 10 === 0) {
            drawSpark(ctx, px, py, angle, gridSize * (0.18 + seededRandom(seed + 12.6) * 0.5), particleColor, alpha * 0.76, gridSize * 0.014);
        }
    }

    drawParticleBurst(ctx, {
        x,
        y,
        progress: Math.min(1, progress / 0.9),
        count: 110,
        radius: radiusPixels * 1.05,
        color,
        secondaryColor,
        seed: 1240,
        size: gridSize * 0.04,
        stretch: 0.78,
        alpha: opacity * 0.85
    });

    ctx.restore();
};

export const renderPrismaticSpray = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const originX = params.fromX ?? params.x ?? 0;
    const originY = params.fromY ?? params.y ?? 0;
    const targetX = params.toX ?? originX + 1;
    const targetY = params.toY ?? originY;
    const x = originX * gridSize + offsetX;
    const y = originY * gridSize + offsetY;
    const angle = Math.atan2(targetY - originY, targetX - originX);
    const spread = Math.PI / 3;
    const length = (params.length || params.size || 12) * gridSize;
    const reveal = Math.min(1, progress / 0.45);
    const opacity = progress < 0.1 ? progress / 0.1 : Math.max(0, (1 - progress) / 0.18);
    const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#4f46e5', '#a855f7'];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = colorWithAlpha('#ffffff', opacity * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, length * reveal, -spread / 2, spread / 2);
    ctx.closePath();
    ctx.fill();

    colors.forEach((rayColor, index) => {
        const lane = -spread / 2 + (index / (colors.length - 1)) * spread;
        const rayProgress = Math.min(1, Math.max(0, (progress - index * 0.025) / 0.55));
        const rayLength = length * rayProgress;
        const wobble = Math.sin(progress * 8 + index * 1.8) * 0.035;

        ctx.strokeStyle = colorWithAlpha(rayColor, opacity * 0.52);
        ctx.lineWidth = gridSize * 0.08;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
            Math.cos(lane + wobble) * rayLength * 0.52,
            Math.sin(lane + wobble) * rayLength * 0.52,
            Math.cos(lane - wobble) * rayLength,
            Math.sin(lane - wobble) * rayLength
        );
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha('#ffffff', opacity * 0.38);
        ctx.lineWidth = gridSize * 0.018;
        ctx.stroke();
    });

    for (let i = 0; i < 154; i++) {
        const seed = i * 6.8 + 2020.4;
        const lane = -spread / 2 + seededRandom(seed) * spread;
        const life = Math.min(1, Math.max(0, (progress - seededRandom(seed + 1.7) * 0.22) / 0.78));
        if (life <= 0) continue;
        const dist = length * life * (0.2 + seededRandom(seed + 3.1) * 0.84);
        const px = Math.cos(lane + Math.sin(progress * 6 + i) * 0.04) * dist;
        const py = Math.sin(lane) * dist;
        const color = colors[i % colors.length];
        const alpha = opacity * Math.sin(life * Math.PI) * (0.2 + seededRandom(seed + 5.9) * 0.48);
        drawGlowParticle(ctx, px, py, gridSize * (0.02 + seededRandom(seed + 8.2) * 0.055), color, alpha, '#ffffff');

        if (i % 11 === 0) {
            drawSpark(ctx, px, py, lane, gridSize * (0.18 + seededRandom(seed + 10.6) * 0.42), color, alpha * 0.7, gridSize * 0.014);
        }
    }

    ctx.restore();
};

export const renderCloudOfDaggers = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const color = params.color || '#cbd5e1';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const opacity = params.persistent ? 0.95 : (progress < 0.14 ? progress / 0.14 : Math.max(0, (1 - progress) / 0.2));
    const half = gridSize * 0.5;
    const spin = progress * Math.PI * 4;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.fillStyle = colorWithAlpha('#111827', opacity * 0.3);
    ctx.fillRect(x - half, y - half, gridSize, gridSize);

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.54);
    ctx.lineWidth = gridSize * 0.025;
    ctx.strokeRect(x - half, y - half, gridSize, gridSize);

    for (let i = 0; i < 18; i++) {
        const seed = i * 8.3 + 2110.7;
        const orbit = spin + i * 1.36;
        const radius = gridSize * (0.1 + seededRandom(seed) * 0.42);
        const px = x + Math.cos(orbit) * radius;
        const py = y + Math.sin(loopPhase(progress, 3) + i * 1.36) * radius * 0.82;
        const bladeAngle = orbit + Math.PI / 2 + Math.sin(loopPhase(progress, 2) + i) * 0.35;
        const bladeLength = gridSize * (0.24 + seededRandom(seed + 2.8) * 0.22);
        const alpha = opacity * (0.42 + seededRandom(seed + 4.9) * 0.42);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(bladeAngle);
        ctx.fillStyle = colorWithAlpha(i % 4 === 0 ? secondaryColor : color, alpha);
        ctx.beginPath();
        ctx.moveTo(0, -bladeLength * 0.55);
        ctx.lineTo(bladeLength * 0.13, bladeLength * 0.28);
        ctx.lineTo(0, bladeLength * 0.46);
        ctx.lineTo(-bladeLength * 0.13, bladeLength * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = colorWithAlpha('#ffffff', alpha * 0.8);
        ctx.lineWidth = gridSize * 0.01;
        ctx.beginPath();
        ctx.moveTo(0, -bladeLength * 0.44);
        ctx.lineTo(0, bladeLength * 0.3);
        ctx.stroke();
        ctx.restore();

        if (i % 3 === 0) {
            drawSpark(ctx, px, py, bladeAngle, gridSize * 0.18, secondaryColor, alpha * 0.65, gridSize * 0.012);
        }
    }

    for (let i = 0; i < 42; i++) {
        const seed = i * 5.2 + 2180.9;
        const life = loopLife(progress, seededRandom(seed + 1.4), 1 + (i % 2));
        const px = x - half + seededRandom(seed + 2.6) * gridSize;
        const py = y - half + seededRandom(seed + 4.1) * gridSize;
        const alpha = opacity * Math.sin(life * Math.PI) * (0.16 + seededRandom(seed + 5.7) * 0.32);
        drawGlowParticle(ctx, px, py, gridSize * (0.014 + seededRandom(seed + 7.4) * 0.032), color, alpha, secondaryColor);
    }

    ctx.restore();
};
