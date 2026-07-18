import { colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, seededRandom } from './ParticleUtils.js';

export const renderTeleportFlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const color = params.color || '#c0c0c0';
    const secondaryColor = params.secondaryColor || '#ffffff';

    const phase1 = Math.max(0, 1 - progress * 2); // Shrink/Implode
    const phase2 = Math.max(0, (progress - 0.5) * 2); // Expand/Explode

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (progress < 0.5) {
        const size = gridSize * (0.25 + phase1 * 0.95);
        ctx.strokeStyle = colorWithAlpha(color, 0.45 + phase1 * 0.35);
        ctx.lineWidth = gridSize * 0.055;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI*2);
        ctx.stroke();

        for (let i = 0; i < 36; i++) {
            const seed = i * 6.7 + 790.2;
            const angle = seededRandom(seed) * Math.PI * 2 + progress * 5.5;
            const pull = phase1 * gridSize * (0.25 + seededRandom(seed + 6.6) * 1.15);
            const spiral = gridSize * Math.sin(progress * Math.PI) * 0.18;
            const px = x + Math.cos(angle) * pull + Math.cos(angle + Math.PI / 2) * spiral;
            const py = y + Math.sin(angle) * pull + Math.sin(angle + Math.PI / 2) * spiral;
            const alpha = phase1 * (0.28 + seededRandom(seed + 9.4) * 0.42);
            drawGlowParticle(ctx, px, py, gridSize * (0.028 + seededRandom(seed + 13.2) * 0.045), color, alpha, secondaryColor);
            if (i % 6 === 0) {
                drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * 0.18, secondaryColor, alpha * 0.62, gridSize * 0.01);
            }
        }
    } else {
        const size = gridSize * phase2 * 1.5;
        const alpha = 1 - phase2;
        const pulse = ctx.createRadialGradient(x, y, 0, x, y, size);
        pulse.addColorStop(0, colorWithAlpha(secondaryColor, alpha * 0.72));
        pulse.addColorStop(0.45, colorWithAlpha(color, alpha * 0.38));
        pulse.addColorStop(1, colorWithAlpha(color, 0));
        ctx.fillStyle = pulse;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI*2);
        ctx.fill();

        drawParticleBurst(ctx, {
            x,
            y,
            progress: phase2,
            count: 28,
            radius: gridSize * 1.45,
            color,
            secondaryColor,
            seed: 820,
            size: gridSize * 0.035,
            alpha: 0.74
        });

        for (let i = 0; i < 18; i++) {
            const seed = i * 9.1 + 835.6;
            const angle = seededRandom(seed) * Math.PI * 2 + phase2 * 1.4;
            const dist = gridSize * (0.18 + seededRandom(seed + 2.8) * 0.92) * phase2;
            const px = x + Math.cos(angle) * dist;
            const py = y + Math.sin(angle) * dist - gridSize * phase2 * (0.05 + seededRandom(seed + 4.9) * 0.18);
            drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + 7.1) * 0.035), secondaryColor, alpha * 0.42, color);
        }
    }

    for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + progress * 4.4;
        const ring = gridSize * (0.35 + Math.sin(progress * Math.PI) * 0.75);
        drawSpark(ctx, x + Math.cos(angle) * ring, y + Math.sin(angle) * ring, angle + Math.PI / 2, gridSize * 0.22, secondaryColor, Math.sin(progress * Math.PI) * 0.45, 1.1);
    }

    ctx.restore();
};
