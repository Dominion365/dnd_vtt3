
/**
 * ShapeChangeEffects.js
 * 
 * Visual effects for Druid Wild Shape, Polymorph, and other transformation spells.
 * Handles the visual transition between two token states or sizes.
 */

import { colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, seededRandom } from './ParticleUtils.js';

export const renderPolymorph = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // A magical transformation sequence
    // 1. Initial swirling energy
    // 2. Bright flash + smoke
    // 3. Reveal new form

    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = (params.size || 1) * gridSize; // Size of the creature
    const color = params.color || '#da70d6';
    const secondaryColor = params.secondaryColor || '#ffffff';

    ctx.save();

    // Phase 1: Swirling Magic (0 - 0.5)
    if (progress < 0.6) {
        const swirlProgress = progress / 0.6;
        const radius = size * (0.55 + swirlProgress * 0.35);

        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1;

        const bands = 4;
        for (let i = 0; i < bands; i++) {
            const angle = (swirlProgress * Math.PI * 4) + (i * Math.PI * 2 / bands);
            const scale = 1 - (swirlProgress * 0.5); // Shrink in

            ctx.strokeStyle = colorWithAlpha(i % 2 === 0 ? color : secondaryColor, 0.62);
            ctx.lineWidth = gridSize * 0.045;

            ctx.beginPath();
            ctx.ellipse(
                x, y,
                radius * scale, radius * 0.3 * scale,
                angle,
                0, Math.PI * 2
            );
            ctx.stroke();
        }

        for (let i = 0; i < 44; i++) {
            const life = (swirlProgress + seededRandom(i + 850.6) * 0.32) % 1;
            const angle = life * Math.PI * 4.8 + seededRandom(i + 857.2) * Math.PI * 2;
            const dist = radius * (1 - life * 0.62) * (0.35 + seededRandom(i + 863.9) * 0.82);
            const px = x + Math.cos(angle) * dist;
            const py = y + Math.sin(angle) * dist * 0.72;
            drawGlowParticle(ctx, px, py, gridSize * (0.04 + seededRandom(i + 870.4) * 0.07), color, (1 - swirlProgress * 0.35) * (1 - life * 0.25) * 0.48, secondaryColor);
        }
    }

    // Phase 2: The Poof (0.4 - 0.7)
    if (progress > 0.4 && progress < 0.8) {
        const poofProgress = (progress - 0.4) / 0.4;
        const maxPoofRadius = size * 1.5;
        const currentPoofRadius = maxPoofRadius * poofProgress;

        const clouds = 12;
        ctx.globalCompositeOperation = 'source-over';

        for (let i = 0; i < clouds; i++) {
            const angle = (i / clouds) * Math.PI * 2 + seededRandom(i + 880.2) * 0.35;
            const dist = currentPoofRadius * (0.25 + seededRandom(i + 886.7) * 0.45);
            const cx = x + Math.cos(angle) * dist;
            const cy = y + Math.sin(angle) * dist;
            const puffSize = size * (0.22 + seededRandom(i + 893.1) * 0.24) * (1 + poofProgress * 0.55);
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, puffSize);
            grad.addColorStop(0, colorWithAlpha(secondaryColor, (1 - poofProgress) * 0.56));
            grad.addColorStop(0.5, colorWithAlpha(color, (1 - poofProgress) * 0.2));
            grad.addColorStop(1, colorWithAlpha(color, 0));

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, puffSize, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalCompositeOperation = 'lighter';
        drawParticleBurst(ctx, {
            x,
            y,
            progress: poofProgress,
            count: 36,
            radius: size * 1.45,
            color,
            secondaryColor,
            seed: 900,
            size: gridSize * 0.045,
            alpha: 0.72
        });
    }

    // Phase 3: Flash (0.5 - 0.6) - Maximum brightness at moment of change
    if (progress > 0.45 && progress < 0.65) {
        const flashProgress = (progress - 0.45) / 0.2;
        // Bell curve intensity
        const intensity = Math.sin(flashProgress * Math.PI);

        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = colorWithAlpha('#ffffff', intensity);
        ctx.globalAlpha = intensity;

        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2 + progress;
            drawSpark(ctx, x, y, angle, size * (0.5 + intensity * 0.7), secondaryColor, intensity * 0.42, 1.4);
        }
    }

    ctx.restore();
};

export const renderWildShape = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // Specifically for Druids - suggestive of bones cracking and fur growing
    // Slightly more primal/organic than generic polymorph

    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = (params.size || 1) * gridSize;

    ctx.save();

    // Growth/Shrink distortion rings
    const pulses = 3;
    const pulseProgress = (progress * pulses) % 1;

    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = params.color || '#8b4513'; // Brown/Fur color
    ctx.lineWidth = 3;
    ctx.globalAlpha = 1 - progress;

    // Organic shaped ring
    ctx.beginPath();
    const nodes = 12;
    for (let i = 0; i <= nodes; i++) {
        const angle = (i / nodes) * Math.PI * 2;
        // Wobbly radius
        const r = size * (0.8 + 0.4 * pulseProgress + 0.1 * Math.sin(angle * 5 + progress * 10));
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Leaves spiraling out
    if (progress < 0.7) {
        const leafCount = 10;
        ctx.fillStyle = '#228b22'; // Forest green

        for (let i = 0; i < leafCount; i++) {
            const p = (progress + i / leafCount) % 1;
            const angle = p * Math.PI * 4;
            const dist = size * p;

            const lx = x + Math.cos(angle) * dist;
            const ly = y + Math.sin(angle) * dist;

            ctx.beginPath();
            ctx.ellipse(lx, ly, 4, 8, angle + Math.PI / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};
