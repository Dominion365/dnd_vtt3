
/**
 * LightEffects.js
 * 
 * High-fidelity lighting and particle effects for spells.
 * These effects utilize additive blending (globalCompositeOperation = 'lighter')
 * to create the appearance of illuminating the environment.
 */

// Helper: Random float between min and max
const random = (min, max) => Math.random() * (max - min) + min;

export const renderHolyBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // A vertical pillar of light that fades in and out
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 1) * gridSize;
    
    // Fade in (0-0.2), Sustain (0.2-0.7), Fade out (0.7-1.0)
    let opacity = 0;
    if (progress < 0.2) opacity = progress / 0.2;
    else if (progress < 0.7) opacity = 1;
    else opacity = 1 - ((progress - 0.7) / 0.3);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = opacity;

    // Core Beam (Vertical)
    // We simulate a 3D beam by drawing a gradient rectangle that fades at edges
    // But since it's top-down, a "Pillar" is usually just a very bright circle 
    // or a cylinder if we have perspective.
    // Let's do a "cylinder from top" look - intense center, soft edge.
    
    const colors = params.colorConfig || { primary: '#fffacd', secondary: '#ffd700' }; // Lemon Chiffon / Gold

    // 1. The ground "splat" of light
    const groundGrad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    groundGrad.addColorStop(0, colors.primary);
    groundGrad.addColorStop(0.5, colors.secondary);
    groundGrad.addColorStop(1, 'rgba(0,0,0,0)');
    
    ctx.fillStyle = groundGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rising particles (sparkles going "up" or just around)
    const particleCount = 20;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < particleCount; i++) {
        // Deterministic particle positions based on time
        const drift = (progress * 100 + i * 10) % 50;
        const angle = i * (Math.PI * 2 / particleCount) + progress;
        
        // Particles spiral up/out
        const dist = (radius * 0.8) * Math.sin(progress * 10 + i);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        
        const pSize = random(1, 3);
        ctx.beginPath();
        ctx.arc(px, py, pSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. Vertical Shaft illusion (optional, maybe just intense bright center)
    ctx.globalAlpha = opacity * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderNovaBlast = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // An explosive burst of light
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = (params.radius || 3) * gridSize;
    
    // Fast expansion
    const currentRadius = maxRadius * Math.pow(progress, 0.5); // Fast start, slow end
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const colors = params.colorConfig || { primary: '#ff4500', secondary: '#ff8c00' };

    // 1. Main Shockwave
    ctx.globalAlpha = opacity;
    const grad = ctx.createRadialGradient(x, y, currentRadius * 0.8, x, y, currentRadius);
    grad.addColorStop(0, colors.secondary);
    grad.addColorStop(0.5, colors.primary);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Central Flash (disappears quickly)
    if (progress < 0.3) {
        ctx.globalAlpha = 1 - (progress / 0.3);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, gridSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. Streaks
    const streakCount = 12;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = colors.secondary;
    ctx.lineWidth = 2;
    
    for (let i = 0; i < streakCount; i++) {
        const angle = (i / streakCount) * Math.PI * 2;
        const startR = currentRadius * 0.2;
        const endR = currentRadius * 0.9;
        
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * startR, y + Math.sin(angle) * startR);
        ctx.lineTo(x + Math.cos(angle) * endR, y + Math.sin(angle) * endR);
        ctx.stroke();
    }

    ctx.restore();
};

export const renderFairyLights = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // Swirling dancing lights
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 2) * gridSize;

    // Fade in/out
    let opacity = 1;
    if (progress < 0.1) opacity = progress / 0.1;
    if (progress > 0.8) opacity = 1 - ((progress - 0.8) / 0.2);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = opacity;

    const ballCount = 5;
    const colors = [
        '#ff00ff', // Magenta
        '#00ffff', // Cyan
        '#ffff00', // Yellow
        '#00ff00', // Green
        '#ff0000'  // Red
    ];

    for (let i = 0; i < ballCount; i++) {
        // Complex Lissajous-like movement or simple orbit
        const t = progress * 5 + i;
        const thisR = radius * (0.5 + 0.3 * Math.sin(t * 0.5));
        const thisAngle = t + (i * (Math.PI * 2 / ballCount));
        
        const bx = x + Math.cos(thisAngle) * thisR;
        const by = y + Math.sin(thisAngle * 0.8) * thisR; // squashed/rotated orbit

        // Draw Glow
        const glowRad = gridSize * 0.4;
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, glowRad);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, colors[i % colors.length]);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, glowRad, 0, Math.PI * 2);
        ctx.fill();

        // Trail (Previous position approximation)
        const prevAngle = (progress - 0.02) * 5 + i + (i * (Math.PI * 2 / ballCount));
        const prevR = radius * (0.5 + 0.3 * Math.sin(((progress - 0.02) * 5 + i) * 0.5));
        const px = x + Math.cos(prevAngle) * prevR;
        const py = y + Math.sin(prevAngle * 0.8) * prevR;
        
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();
    }

    ctx.restore();
};

export const renderEnergyBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // Intense beam with core and outer glow
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const colors = params.colorConfig || { primary: '#8a2be2', secondary: '#4b0082' }; // Violet

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    
    // Beam grows and shrinks
    let width = 5;
    if (progress < 0.1) width = 5 * (progress / 0.1);
    else if (progress > 0.8) width = 5 * (1 - (progress - 0.8) / 0.2);
    else width = 5 + Math.sin(progress * 20) * 2; // Pulsing

    // Outer Glow
    ctx.lineWidth = width * 4;
    ctx.strokeStyle = colors.secondary;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Inner Glow
    ctx.lineWidth = width * 2;
    ctx.strokeStyle = colors.primary;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Core White
    ctx.lineWidth = width * 0.8;
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Impact Flare
    if (progress > 0.1 && progress < 0.9) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(endX, endY, width * 2, 0, Math.PI * 2);
        ctx.fill();
        
        const impactGrad = ctx.createRadialGradient(endX, endY, 0, endX, endY, width * 4);
        impactGrad.addColorStop(0, '#ffffff');
        impactGrad.addColorStop(0.5, colors.primary);
        impactGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = impactGrad;
        ctx.beginPath();
        ctx.arc(endX, endY, width * 4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderHealingParticles = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.5;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const particles = 15;
    const colors = params.colorConfig || { primary: '#00ff00', secondary: '#adff2f' };

    for (let i = 0; i < particles; i++) {
        // Particles move upwards and fade
        const seed = i * 113;
        const pSpeed = 1 + (seed % 10) / 10;
        const pAngle = (seed % 360) * (Math.PI / 180);
        
        // Initial random position in circle
        const r = (seed % 100) / 100 * radius;
        const startPx = x + Math.cos(pAngle) * r;
        const startPy = y + Math.sin(pAngle) * r;

        // Move up
        const py = startPy - (progress * gridSize * 2 * pSpeed);
        const px = startPx + Math.sin(progress * 5 + i) * 5; // Wiggle

        const alpha = 1 - progress;
        
        // Cross shape or circle
        ctx.translate(px, py);
        ctx.rotate(progress);

        ctx.fillStyle = colors.primary;
        ctx.globalAlpha = alpha;
        
        // Draw little cross
        const size = 3;
        ctx.fillRect(-size, -1, size*2, 2);
        ctx.fillRect(-1, -size, 2, size*2);

        ctx.rotate(-progress);
        ctx.translate(-px, -py);
    }

    // Ground glow
    ctx.globalAlpha = 0.3 * (1 - progress);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, colors.secondary);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};
