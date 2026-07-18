
/**
 * LightEffects.js
 * 
 * High-fidelity lighting and particle effects for spells.
 * These effects utilize additive blending (globalCompositeOperation = 'lighter')
 * to create the appearance of illuminating the environment.
 */

import { clamp01, colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

export const renderHolyBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 1) * gridSize;
    
    // Fade in (0-0.2), Sustain (0.2-0.7), Fade out (0.7-1.0)
    let opacity = 1;
    if (!params.persistent) {
        if (progress < 0.2) opacity = progress / 0.2;
        else if (progress >= 0.7) opacity = 1 - ((progress - 0.7) / 0.3);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = opacity;
    
    const colors = params.colorConfig || { primary: '#fffacd', secondary: '#ffd700' }; // Lemon Chiffon / Gold
    const pulse = params.persistent
        ? 0.5 + Math.sin(loopPhase(progress)) * 0.5
        : Math.sin(progress * Math.PI);

    const groundGrad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    groundGrad.addColorStop(0, colorWithAlpha('#ffffff', opacity * 0.82));
    groundGrad.addColorStop(0.3, colorWithAlpha(colors.primary, opacity * 0.58));
    groundGrad.addColorStop(0.72, colorWithAlpha(colors.secondary, opacity * 0.22));
    groundGrad.addColorStop(1, colorWithAlpha(colors.secondary, 0));
    
    ctx.fillStyle = groundGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 3; i++) {
        const ringProgress = params.persistent
            ? loopLife(progress, i * 0.27)
            : clamp01((progress - i * 0.12) / 0.7);
        if (ringProgress <= 0 || ringProgress >= 1) continue;
        const ringAlpha = params.persistent ? Math.sin(ringProgress * Math.PI) : 1 - ringProgress;
        ctx.strokeStyle = colorWithAlpha(i === 0 ? '#ffffff' : colors.secondary, opacity * ringAlpha * 0.42);
        ctx.lineWidth = gridSize * (0.045 - i * 0.008);
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.18 + ringProgress * 0.82), 0, Math.PI * 2);
        ctx.stroke();
    }

    const particleCount = 48;
    for (let i = 0; i < particleCount; i++) {
        const life = loopLife(progress, seededRandom(i + 10.5), 1 + (i % 2));
        const angle = seededRandom(i + 20.25) * Math.PI * 2 + loopPhase(progress);
        const dist = radius * Math.sqrt(seededRandom(i + 31.75)) * (0.22 + life * 0.7);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        const pAlpha = opacity * Math.sin(life * Math.PI) * 0.74;

        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(i + 41.1) * 0.055), colors.secondary, pAlpha, '#ffffff');
    }

    for (let i = 0; i < 18; i++) {
        const angle = seededRandom(i + 53.2) * Math.PI * 2;
        const inner = radius * (0.08 + seededRandom(i + 59.6) * 0.32);
        drawSpark(
            ctx,
            x + Math.cos(angle) * inner,
            y + Math.sin(angle) * inner,
            angle,
            radius * (0.16 + seededRandom(i + 65.1) * 0.24) * (0.45 + pulse * 0.55),
            i % 3 === 0 ? '#ffffff' : colors.secondary,
            opacity * (0.18 + pulse * 0.24),
            1.2
        );
    }

    ctx.restore();
};

export const renderNovaBlast = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // An explosive burst of light
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = (params.radius || 3) * gridSize;
    const reveal = Math.pow(clamp01(progress / 0.82), 0.48);
    const currentRadius = maxRadius * reveal;
    const opacity = progress < 0.08 ? progress / 0.08 : Math.max(0, (1 - progress) / 0.24);
    const pulse = Math.sin(progress * Math.PI);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const colors = params.colorConfig || { primary: '#ff4500', secondary: '#ff8c00' };

    const wash = ctx.createRadialGradient(x, y, 0, x, y, Math.max(currentRadius, gridSize));
    wash.addColorStop(0, colorWithAlpha('#ffffff', opacity * 0.34));
    wash.addColorStop(0.28, colorWithAlpha(colors.secondary, opacity * 0.22));
    wash.addColorStop(0.68, colorWithAlpha(colors.primary, opacity * 0.1));
    wash.addColorStop(1, colorWithAlpha(colors.primary, 0));

    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius, 0, Math.PI * 2);
    ctx.fill();

    if (progress < 0.24) {
        drawParticleBurst(ctx, {
            x,
            y,
            progress: progress / 0.24,
            count: 64,
            radius: gridSize * 2.5,
            color: colors.secondary,
            secondaryColor: '#ffffff',
            seed: 45,
            size: gridSize * 0.055,
            stretch: 0.72,
            alpha: 1 - progress / 0.24
        });
    }

    for (let ring = 0; ring < 4; ring++) {
        const local = clamp01((progress - ring * 0.06) / 0.7);
        if (local <= 0 || local >= 1) continue;
        ctx.strokeStyle = colorWithAlpha(ring === 0 ? '#ffffff' : colors.secondary, opacity * (1 - local) * (0.42 - ring * 0.055));
        ctx.lineWidth = gridSize * (0.07 - ring * 0.01);
        ctx.beginPath();
        ctx.arc(x, y, maxRadius * Math.pow(local, 0.55), 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = 0; i < 190; i++) {
        const seed = i * 8.37 + 90.2;
        const life = clamp01((progress * (1.05 + seededRandom(seed) * 0.28)) - seededRandom(seed + 1.7) * 0.18);
        if (life <= 0) continue;
        const angle = seededRandom(seed + 3.3) * Math.PI * 2 + Math.sin(progress * 3 + i) * 0.08;
        const lane = Math.pow(life, 0.52) * maxRadius * (0.22 + seededRandom(seed + 5.1) * 0.86);
        const shell = Math.sin(life * Math.PI);
        const sideJitter = (seededRandom(seed + 7.8) - 0.5) * gridSize * 0.6 * (1 - life);
        const px = x + Math.cos(angle) * lane + Math.cos(angle + Math.PI / 2) * sideJitter;
        const py = y + Math.sin(angle) * lane * 0.86 + Math.sin(angle + Math.PI / 2) * sideJitter * 0.5;
        const size = gridSize * (0.026 + seededRandom(seed + 9.4) * 0.075) * (0.72 + pulse * 0.75);
        const alpha = opacity * shell * (0.22 + seededRandom(seed + 11.6) * 0.56);
        const color = i % 8 === 0 ? '#ffffff' : (i % 3 === 0 ? colors.secondary : colors.primary);

        drawGlowParticle(ctx, px, py, size * 2.4, color, alpha, '#ffffff');
        if (i % 9 === 0) {
            drawSpark(ctx, px, py, angle, gridSize * (0.2 + seededRandom(seed + 13.8) * 0.48), color, alpha * 0.72, gridSize * 0.014);
        }
    }

    drawParticleBurst(ctx, {
        x,
        y,
        progress: clamp01(progress / 0.9),
        count: 96,
        radius: maxRadius * 1.05,
        color: colors.primary,
        secondaryColor: colors.secondary,
        seed: 145,
        size: gridSize * 0.045,
        stretch: 0.78,
        alpha: opacity * 0.82
    });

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
    if (!params.persistent) {
        if (progress < 0.1) opacity = progress / 0.1;
        if (progress > 0.8) opacity = 1 - ((progress - 0.8) / 0.2);
    }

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
        const phase = loopPhase(progress) + i * Math.PI * 2 / ballCount;
        const thisR = radius * (0.5 + 0.3 * Math.sin(loopPhase(progress, 2) + i));
        const thisAngle = phase;
        
        const bx = x + Math.cos(thisAngle) * thisR;
        const by = y + Math.sin(loopPhase(progress, 2) + i) * thisR;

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
        const prevAngle = loopPhase(progress - 0.02) + i * Math.PI * 2 / ballCount;
        const prevR = radius * (0.5 + 0.3 * Math.sin(loopPhase(progress - 0.02, 2) + i));
        const px = x + Math.cos(prevAngle) * prevR;
        const py = y + Math.sin(loopPhase(progress - 0.02, 2) + i) * prevR;
        
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();

        for (let j = 0; j < 4; j++) {
            const trailLife = loopLife(progress, seededRandom(i * 9 + j), 1 + (j % 2));
            const trailAngle = thisAngle - trailLife * 0.7;
            const tx = x + Math.cos(trailAngle) * thisR;
            const ty = y + Math.sin(trailAngle * 0.8) * thisR;
            drawGlowParticle(ctx, tx, ty, gridSize * 0.11 * (1 - trailLife), colors[i % colors.length], opacity * Math.sin(trailLife * Math.PI) * 0.55);
        }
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

    const dx = endX - startX;
    const dy = endY - startY;
    const angle = Math.atan2(dy, dx);
    const normal = angle + Math.PI / 2;
    const beamLength = Math.sqrt(dx * dx + dy * dy);
    const particleCount = 36;
    for (let i = 0; i < particleCount; i++) {
        const life = (progress * 1.8 + seededRandom(i + 70.2)) % 1;
        const travel = life * beamLength;
        const swirl = Math.sin(life * Math.PI * 4 + i) * width * 2.4;
        const px = startX + Math.cos(angle) * travel + Math.cos(normal) * swirl;
        const py = startY + Math.sin(angle) * travel + Math.sin(normal) * swirl;
        const pAlpha = (progress > 0.82 ? Math.max(0, (1 - progress) / 0.18) : 1) * (1 - life * 0.35);

        drawGlowParticle(ctx, px, py, width * (0.75 + seededRandom(i + 82.4) * 0.65), colors.primary, pAlpha * 0.62, '#ffffff');
        if (i % 4 === 0) {
            drawSpark(ctx, px, py, angle, gridSize * 0.28, colors.secondary, pAlpha * 0.42, 1.2);
        }
    }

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

    for (let i = 0; i < particles * 3; i++) {
        // Particles move upwards and fade
        const pSpeed = 0.6 + seededRandom(i + 93.4) * 1.5;
        const pAngle = seededRandom(i + 101.2) * Math.PI * 2;
        
        // Initial random position in circle
        const r = Math.sqrt(seededRandom(i + 111.6)) * radius;
        const startPx = x + Math.cos(pAngle) * r;
        const startPy = y + Math.sin(pAngle) * r;

        const life = params.persistent
            ? loopLife(progress, seededRandom(i + 118.2), 1 + (i % 2))
            : progress;
        const py = startPy - (life * gridSize * 2 * pSpeed);
        const px = startPx + Math.sin(loopPhase(progress, 2) + i) * gridSize * 0.12;
        const alpha = params.persistent ? Math.sin(life * Math.PI) : 1 - progress;
        
        drawGlowParticle(ctx, px, py, gridSize * (0.04 + seededRandom(i + 124.5) * 0.06), colors.primary, alpha * 0.42, colors.secondary);

        ctx.translate(px, py);
        ctx.rotate(loopPhase(progress) + i);

        ctx.fillStyle = colors.primary;
        ctx.globalAlpha = alpha * 0.9;
        
        const size = 2.5 + seededRandom(i + 133.1) * 2.5;
        ctx.fillRect(-size, -1, size*2, 2);
        ctx.fillRect(-1, -size, 2, size*2);

        ctx.rotate(-(loopPhase(progress) + i));
        ctx.translate(-px, -py);
    }

    // Ground glow
    ctx.globalAlpha = params.persistent
        ? 0.24 + Math.sin(loopPhase(progress)) * 0.06
        : 0.3 * (1 - progress);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, colors.secondary);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};
