
/**
 * ShapeChangeEffects.js
 * 
 * Visual effects for Druid Wild Shape, Polymorph, and other transformation spells.
 * Handles the visual transition between two token states or sizes.
 */

export const renderPolymorph = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // A magical transformation sequence
    // 1. Initial swirling energy
    // 2. Bright flash + smoke
    // 3. Reveal new form

    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = (params.size || 1) * gridSize; // Size of the creature

    ctx.save();

    // Phase 1: Swirling Magic (0 - 0.5)
    if (progress < 0.6) {
        const swirlProgress = progress / 0.6;
        const radius = size * 0.8;

        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1;

        // Swirling bands
        const bands = 3;
        for (let i = 0; i < bands; i++) {
            const angle = (swirlProgress * Math.PI * 4) + (i * Math.PI * 2 / bands);
            const scale = 1 - (swirlProgress * 0.5); // Shrink in

            ctx.strokeStyle = params.color || '#32cd32'; // Default nature green
            ctx.lineWidth = 4;

            ctx.beginPath();
            ctx.ellipse(
                x, y,
                radius * scale, radius * 0.3 * scale,
                angle,
                0, Math.PI * 2
            );
            ctx.stroke();
        }
    }

    // Phase 2: The Poof (0.4 - 0.7)
    if (progress > 0.4 && progress < 0.8) {
        const poofProgress = (progress - 0.4) / 0.4;
        const maxPoofRadius = size * 1.5;
        const currentPoofRadius = maxPoofRadius * poofProgress;

        // Smoke clouds
        const clouds = 8;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#f0f0f0'; // White smoke
        ctx.globalAlpha = 1 - poofProgress; // Fade out

        for (let i = 0; i < clouds; i++) {
            const angle = (i / clouds) * Math.PI * 2;
            const dist = currentPoofRadius * 0.5;
            const cx = x + Math.cos(angle) * dist;
            const cy = y + Math.sin(angle) * dist;
            const puffSize = size * 0.4 * (1 + poofProgress);

            ctx.beginPath();
            ctx.arc(cx, cy, puffSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Phase 3: Flash (0.5 - 0.6) - Maximum brightness at moment of change
    if (progress > 0.45 && progress < 0.65) {
        const flashProgress = (progress - 0.45) / 0.2;
        // Bell curve intensity
        const intensity = Math.sin(flashProgress * Math.PI);

        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = intensity;

        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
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
