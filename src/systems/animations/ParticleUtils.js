export const clamp01 = (value) => Math.max(0, Math.min(1, value));

export const loopPhase = (progress, turns = 1) => progress * Math.PI * 2 * turns;

export const loopLife = (progress, offset = 0, cycles = 1) => (
    (progress * cycles + offset) % 1 + 1
) % 1;

export const seededRandom = (seed) => {
    const value = Math.sin(seed * 12.9898) * 43758.5453;
    return value - Math.floor(value);
};

export const colorWithAlpha = (color, alpha) => {
    if (!color || typeof color !== 'string') return `rgba(255, 255, 255, ${alpha})`;

    if (color.startsWith('#')) {
        const normalized = color.length === 4
            ? color.slice(1).split('').map((char) => char + char).join('')
            : color.slice(1);
        const value = parseInt(normalized, 16);
        if (!Number.isNaN(value) && normalized.length === 6) {
            return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
        }
    }

    if (color.startsWith('rgb(')) {
        return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
    }

    if (color.startsWith('rgba(')) {
        return color.replace(/rgba\(([^)]+),\s*[^,\s)]+\)$/, `rgba($1, ${alpha})`);
    }

    if (color.startsWith('hsl(')) {
        return color.replace('hsl(', 'hsla(').replace(')', `, ${alpha})`);
    }

    if (color.startsWith('hsla(')) {
        return color.replace(/hsla\(([^)]+),\s*[^,\s)]+\)$/, `hsla($1, ${alpha})`);
    }

    return color;
};

export const drawGlowParticle = (ctx, x, y, radius, color, alpha = 1, coreColor = '#ffffff') => {
    if (alpha <= 0 || radius <= 0) return;

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, colorWithAlpha(coreColor, alpha));
    gradient.addColorStop(0.38, colorWithAlpha(color, alpha * 0.85));
    gradient.addColorStop(1, colorWithAlpha(color, 0));

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
};

export const drawSpark = (ctx, x, y, angle, length, color, alpha = 1, width = 1.5) => {
    if (alpha <= 0 || length <= 0) return;

    ctx.strokeStyle = colorWithAlpha(color, alpha);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
};

export const drawParticleBurst = (ctx, {
    x,
    y,
    progress,
    count = 24,
    radius = 80,
    color = '#ffffff',
    secondaryColor = '#ffffff',
    seed = 1,
    size = 4,
    gravity = 0,
    stretch = 1,
    alpha = 1
}) => {
    const life = clamp01(progress);
    const fade = (1 - life) * alpha;

    for (let i = 0; i < count; i++) {
        const a = seededRandom(seed + i * 1.7) * Math.PI * 2;
        const speed = radius * (0.18 + seededRandom(seed + i * 3.9) * 0.82);
        const drift = Math.sin(life * Math.PI + i) * radius * 0.035;
        const px = x + Math.cos(a) * speed * life + Math.cos(a + Math.PI / 2) * drift;
        const py = y + Math.sin(a) * speed * life * stretch + gravity * life * life;
        const particleSize = size * (0.55 + seededRandom(seed + i * 5.3) * 0.9) * (0.35 + fade);
        const particleColor = i % 3 === 0 ? secondaryColor : color;

        drawGlowParticle(ctx, px, py, particleSize, particleColor, fade * (0.55 + seededRandom(seed + i * 7.1) * 0.45), secondaryColor);
    }
};
