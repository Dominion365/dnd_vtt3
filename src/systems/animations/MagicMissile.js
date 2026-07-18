import { drawGlowParticle, drawParticleBurst, drawSpark, seededRandom } from './ParticleUtils.js';

export const renderMagicMissile = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // If params.count is defined, we render a swarm of missiles towards the target
    // Otherwise fallback to single missile
    const count = params.count || 1;
    const targets = params.targets || [{ x: params.toX, y: params.toY }]; // Support multiple targets in one anim call?
    // Actually, usually AnimationManager calls this ONCE per missile or uses playMagicMissile helper.
    // Let's make "renderMagicMissile" handle a SINGLE missile, but make it fancier.
    // AND create a new "renderMagicMissileSwarm" if we want to show many at once.

    // BUT, the user asked for "different amounts ... based on casting level".
    // The previous implementation of `playMagicMissile` in AnimationManager spawned individual animations.
    // To make it look like a swarm, we should improve the TRAIL and maybe have multiple "heads" if it's a high level?
    // Or just trust the AnimationManager to spawn N of them.
    // LET'S UPGRADE VISUALS:

    const cellCenter = gridSize / 2;
    const startX = params.fromX * gridSize + offsetX + cellCenter;
    const startY = params.fromY * gridSize + offsetY + cellCenter;
    const endX = params.toX * gridSize + offsetX + cellCenter;
    const endY = params.toY * gridSize + offsetY + cellCenter;

    // Complex path: Bézier curve with wobbles
    // Control point varies by progress to create "seeking" wiggle
    const dx = endX - startX;
    const dy = endY - startY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);

    // Unique wobble per missile (using startX as seed)
    const seed = startX * 13 + startY * 7;
    const wobbleFreq = 6;
    const wobbleAmp = 30 * (1 - progress); // Reduces as hits target
    const wobble = Math.sin(progress * Math.PI * wobbleFreq + seed) * wobbleAmp;

    // Arc offset (so they don't all travel straight line)
    const arcHeight = (params.controlPointOffset || 0) * 50;
    const arcX = startX + dx * 0.5 + Math.cos(angle + Math.PI / 2) * (wobble + arcHeight);
    const arcY = startY + dy * 0.5 + Math.sin(angle + Math.PI / 2) * (wobble + arcHeight);

    // Quadratic Bezier interpolation calculation
    // P = (1-t)^2 * P0 + 2(1-t)t * P1 + t^2 * P2
    const t = progress;
    const invT = 1 - t;

    const currentX = (invT * invT * startX) + (2 * invT * t * arcX) + (t * t * endX);
    const currentY = (invT * invT * startY) + (2 * invT * t * arcY) + (t * t * endY);

    const pointAt = (value) => {
        const localInvT = 1 - value;
        const wAmp = 30 * (1 - value);
        const w = Math.sin(value * Math.PI * wobbleFreq + seed) * wAmp;
        const ax = startX + dx * 0.5 + Math.cos(angle + Math.PI / 2) * (w + arcHeight);
        const ay = startY + dy * 0.5 + Math.sin(angle + Math.PI / 2) * (w + arcHeight);

        return {
            x: (localInvT * localInvT * startX) + (2 * localInvT * value * ax) + (value * value * endX),
            y: (localInvT * localInvT * startY) + (2 * localInvT * value * ay) + (value * value * endY)
        };
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Energy Core
    const color = params.color || '#8a2be2'; // Violet
    const trailColor = params.trailColor || '#dda0dd'; // Plum

    for (let i = 0; i < 42; i++) {
        const lag = 0.025 + seededRandom(seed + i * 7.5) * 0.38;
        const lagT = Math.max(0, t - lag);
        const point = pointAt(lagT);
        const driftAngle = angle + Math.PI / 2;
        const scatter = (seededRandom(seed + i * 11.2) - 0.5) * gridSize * 0.34 * (1 - lag);
        const pulse = Math.sin(progress * Math.PI * 7 + i) * 0.5 + 0.5;
        const px = point.x + Math.cos(driftAngle) * scatter;
        const py = point.y + Math.sin(driftAngle) * scatter;
        const alpha = (1 - lag * 1.9) * (0.25 + pulse * 0.48);

        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + i * 15.4) * 0.05), i % 4 === 0 ? trailColor : color, alpha, '#ffffff');
        if (i % 7 === 0) {
            drawSpark(ctx, px, py, angle + (seededRandom(seed + i * 19.6) - 0.5) * 1.1, gridSize * (0.12 + seededRandom(seed + i * 22.8) * 0.22), trailColor, alpha * 0.65, 1);
        }
    }

    drawGlowParticle(ctx, currentX, currentY, gridSize * 0.18, color, 0.9, trailColor);
    drawGlowParticle(ctx, currentX, currentY, gridSize * 0.075, trailColor, 1, '#ffffff');

    for (let i = 0; i < 3; i++) {
        const orbit = progress * Math.PI * 8 + i * (Math.PI * 2 / 3);
        const ox = currentX + Math.cos(orbit) * gridSize * 0.18;
        const oy = currentY + Math.sin(orbit) * gridSize * 0.18;
        drawGlowParticle(ctx, ox, oy, gridSize * 0.045, trailColor, 0.75, '#ffffff');
    }

    if (progress > 0.86) {
        drawParticleBurst(ctx, {
            x: endX,
            y: endY,
            progress: (progress - 0.86) / 0.14,
            count: 22,
            radius: gridSize * 0.85,
            color,
            secondaryColor: trailColor,
            seed: seed + 240,
            size: gridSize * 0.035,
            alpha: 0.85
        });
    }

    ctx.restore();
};
