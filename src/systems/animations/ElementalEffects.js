import { clamp01, colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

export const renderLightningStorm = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radiusPixels = (params.radius || 2) * gridSize;
    const color = params.color || '#ffffff';
    const secondaryColor = params.secondaryColor || '#00ffff';
    const opacity = params.persistent ? 1 : (progress < 0.12 ? progress / 0.12 : Math.max(0, (1 - progress) / 0.24));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const fieldGradient = ctx.createRadialGradient(x, y, radiusPixels * 0.12, x, y, radiusPixels);
    fieldGradient.addColorStop(0, colorWithAlpha(secondaryColor, opacity * 0.08));
    fieldGradient.addColorStop(0.72, colorWithAlpha(secondaryColor, opacity * 0.05));
    fieldGradient.addColorStop(1, colorWithAlpha(secondaryColor, 0));
    ctx.fillStyle = fieldGradient;
    ctx.beginPath();
    ctx.arc(x, y, radiusPixels, 0, Math.PI * 2);
    ctx.fill();

    const ambientCount = 74;
    for (let i = 0; i < ambientCount; i++) {
        const seed = i * 9.37 + 14.8;
        const angle = loopPhase(progress, 1 + (i % 2)) + seededRandom(seed + 2.1) * Math.PI * 2 + seededRandom(seed + 3.4) * 0.4;
        const dist = radiusPixels * Math.sqrt(seededRandom(seed + 5.2)) * 0.96;
        const pull = Math.sin(loopPhase(progress, 3) + i) * gridSize * 0.05;
        const px = x + Math.cos(angle) * (dist + pull);
        const py = y + Math.sin(angle) * (dist * 0.78 + pull);
        const sparkAlpha = opacity * (0.16 + seededRandom(seed + 7.7) * 0.34) * (0.65 + Math.sin(loopPhase(progress, 3) + i) * 0.35);
        const size = gridSize * (0.018 + seededRandom(seed + 8.8) * 0.034);
        drawGlowParticle(ctx, px, py, size * 2.7, i % 5 === 0 ? color : secondaryColor, sparkAlpha, color);
        if (i % 11 === 0) {
            drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * (0.12 + seededRandom(seed + 11.4) * 0.16), color, sparkAlpha * 0.75, gridSize * 0.015);
        }
    }

    const strikeCount = 4;
    for (let i = 0; i < strikeCount; i++) {
        const strikePosition = progress * 4 + i * 0.23;
        const strikeCycle = strikePosition % 1;
        if (strikeCycle < 0.5) {
            const seed = i * 111 + (Math.floor(strikePosition) % 4);
            const impactAngle = seededRandom(seed + 1.5) * Math.PI * 2;
            const impactDistance = radiusPixels * Math.sqrt(seededRandom(seed + 3.2)) * 0.82;
            const ex = x + Math.cos(impactAngle) * impactDistance;
            const ey = y + Math.sin(impactAngle) * impactDistance * 0.72;
            const strikeLife = strikeCycle / 0.5;
            const flash = Math.sin(strikeLife * Math.PI);
            const arrival = Math.min(1, strikeLife / 0.28);

            for (let j = 0; j < 42; j++) {
                const rainSeed = seed + j * 6.33;
                const fall = (strikeLife * 1.25 + seededRandom(rainSeed)) % 1;
                const side = (seededRandom(rainSeed + 1.6) - 0.5) * radiusPixels * 0.62 * (1 - fall * 0.55);
                const lead = -radiusPixels * (1.1 - fall) + gridSize * 0.2 * Math.sin(j + loopPhase(progress, 3));
                const px = ex + side;
                const py = ey + lead;
                const alpha = opacity * flash * (1 - fall * 0.35) * (0.24 + seededRandom(rainSeed + 2.5) * 0.42);
                drawGlowParticle(ctx, px, py, gridSize * (0.03 + seededRandom(rainSeed + 3.8) * 0.035), secondaryColor, alpha, color);
            }

            ctx.shadowColor = secondaryColor;
            ctx.shadowBlur = gridSize * 0.34;
            for (let layer = 0; layer < 3; layer++) {
                ctx.globalAlpha = opacity * flash * (layer === 0 ? 0.24 : layer === 1 ? 0.48 : 0.95);
                ctx.strokeStyle = layer === 2 ? color : secondaryColor;
                ctx.lineWidth = gridSize * (layer === 0 ? 0.11 : layer === 1 ? 0.055 : 0.024);
                ctx.beginPath();
                const sx = ex + (seededRandom(seed + 40 + layer) - 0.5) * gridSize * 0.45;
                const sy = ey - radiusPixels * (1.05 - 0.32 * arrival);
                ctx.moveTo(sx, sy);

                const segments = 7;
                for (let j = 1; j < segments; j++) {
                    const t = j / segments;
                    const tx = sx + (ex - sx) * t;
                    const ty = sy + (ey - sy) * t;
                    const jagged = (seededRandom(seed + layer * 19 + j * 17.3) - 0.5) * gridSize * (0.26 + layer * 0.08) * (1 - t * 0.25);
                    ctx.lineTo(tx + jagged, ty);
                }
                ctx.lineTo(ex, ey);
                ctx.stroke();
            }

            for (let b = 0; b < 8; b++) {
                const branchAngle = seededRandom(seed + b * 5.8) * Math.PI * 2;
                const len = radiusPixels * (0.12 + seededRandom(seed + b * 4.1) * 0.25) * flash;
                drawSpark(ctx, ex, ey, branchAngle, len, b % 2 ? color : secondaryColor, opacity * flash * 0.9, gridSize * 0.026);
            }

            drawGlowParticle(ctx, ex, ey, gridSize * (0.22 + flash * 0.22), secondaryColor, opacity * flash * 0.8, color);
            drawParticleBurst(ctx, {
                x: ex,
                y: ey,
                progress: strikeLife,
                count: 34,
                radius: gridSize * 1.1,
                color: secondaryColor,
                secondaryColor: color,
                seed: seed + 45,
                size: gridSize * 0.032,
                stretch: 0.48,
                alpha: opacity * 0.9
            });
        }
    }

    ctx.restore();
};

export const renderLightningBolt = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const targetX = params.toX * gridSize + offsetX;
    const targetY = params.toY * gridSize + offsetY;
    const angle = Math.atan2(targetY - startY, targetX - startX);
    const length = (params.length || 20) * gridSize;
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;
    const reveal = Math.min(1, progress / 0.28);
    const fade = progress > 0.62 ? Math.max(0, (1 - progress) / 0.38) : 1;
    const currentEndX = startX + (endX - startX) * reveal;
    const currentEndY = startY + (endY - startY) * reveal;
    const color = params.color || '#ffffff';
    const secondaryColor = params.secondaryColor || '#00bfff';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawFork = (offset, width, alpha, segments, forkScale = 1) => {
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        for (let i = 1; i <= segments; i++) {
            const t = i / segments;
            const baseX = startX + (currentEndX - startX) * t;
            const baseY = startY + (currentEndY - startY) * t;
            const jag = Math.sin(i * 12.9898 + progress * 28 + offset) * gridSize * 0.18 * forkScale;
            const sideX = Math.cos(angle + Math.PI / 2) * jag;
            const sideY = Math.sin(angle + Math.PI / 2) * jag;
            ctx.lineTo(baseX + sideX, baseY + sideY);
        }
        ctx.strokeStyle = alpha >= 0.65 ? color : secondaryColor;
        ctx.lineWidth = width;
        ctx.shadowColor = secondaryColor;
        ctx.shadowBlur = width * 4;
        ctx.stroke();
    };

    drawFork(0, gridSize * 0.16, 0.35, 16, 0.5);
    drawFork(8, gridSize * 0.08, 0.7, 18, 0.9);
    drawFork(19, gridSize * 0.035, 1, 20, 1.2);

    for (let i = 2; i < 14; i += 3) {
        const t = i / 16;
        if (t > reveal) continue;
        const branchX = startX + (endX - startX) * t;
        const branchY = startY + (endY - startY) * t;
        const side = i % 2 === 0 ? 1 : -1;
        const branchAngle = angle + side * (0.55 + Math.sin(i) * 0.2);
        const branchLength = gridSize * (0.55 + (i % 4) * 0.18) * fade;

        ctx.beginPath();
        ctx.moveTo(branchX, branchY);
        ctx.lineTo(
            branchX + Math.cos(branchAngle) * branchLength,
            branchY + Math.sin(branchAngle) * branchLength
        );
        ctx.strokeStyle = `rgba(180, 235, 255, ${0.55 * fade})`;
        ctx.lineWidth = gridSize * 0.035;
        ctx.stroke();
    }

    for (let i = 0; i < 54; i++) {
        const t = seededRandom(i + 300.4) * reveal;
        const baseX = startX + (endX - startX) * t;
        const baseY = startY + (endY - startY) * t;
        const scatter = (seededRandom(i + 307.8) - 0.5) * gridSize * 0.8 * fade;
        const px = baseX + Math.cos(angle + Math.PI / 2) * scatter;
        const py = baseY + Math.sin(angle + Math.PI / 2) * scatter;
        const sparkAngle = angle + (seededRandom(i + 314.2) - 0.5) * 1.2;
        const pAlpha = fade * (0.25 + seededRandom(i + 320.1) * 0.55);

        drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(i + 326.9) * 0.04), secondaryColor, pAlpha, '#ffffff');
        if (i % 3 === 0) {
            drawSpark(ctx, px, py, sparkAngle, gridSize * (0.18 + seededRandom(i + 332.4) * 0.42), color, pAlpha, 1.3);
        }
    }

    const flashRadius = gridSize * (0.35 + Math.sin(progress * Math.PI) * 0.25);
    const flash = ctx.createRadialGradient(startX, startY, 0, startX, startY, flashRadius);
    flash.addColorStop(0, `rgba(255, 255, 255, ${0.8 * fade})`);
    flash.addColorStop(1, 'rgba(0, 191, 255, 0)');
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(startX, startY, flashRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderSonicRipple = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = (params.radius || 1.5) * gridSize;
    const color = params.color || '#d3d3d3';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const fade = 1 - progress;

    const rippleCount = 3;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade;

    for (let i = 0; i < rippleCount; i++) {
        const rippleProgress = (progress * 3 + i) % 1; // Loops
        const currentRadius = maxRadius * rippleProgress;

        if (progress > 0.8 && rippleProgress < 0.2) continue; // Stop new ripples at end

        ctx.beginPath();
        ctx.arc(x, y, currentRadius, 0, Math.PI * 2);

        // Distortion effect via layered strokes
        ctx.strokeStyle = colorWithAlpha(i === 0 ? secondaryColor : color, fade * (1 - rippleProgress) * 0.75);
        ctx.lineWidth = gridSize * (0.09 - i * 0.018) * (1 - rippleProgress);
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(secondaryColor, fade * (1 - rippleProgress) * 0.55);
        ctx.lineWidth = gridSize * 0.012;
        ctx.stroke();
    }

    const pressure = ctx.createRadialGradient(x, y, maxRadius * 0.08, x, y, maxRadius * Math.max(0.2, progress));
    pressure.addColorStop(0, colorWithAlpha(secondaryColor, fade * 0.16));
    pressure.addColorStop(0.55, colorWithAlpha(color, fade * 0.08));
    pressure.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = pressure;
    ctx.beginPath();
    ctx.arc(x, y, maxRadius * Math.max(0.2, progress), 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 28; i++) {
        const life = (progress * 1.35 + seededRandom(i + 350.2) * 0.25) % 1;
        const angle = seededRandom(i + 356.7) * Math.PI * 2;
        const dist = maxRadius * life * (0.35 + seededRandom(i + 362.8) * 0.75);
        const wobble = Math.sin(progress * 16 + i) * gridSize * 0.04;
        const px = x + Math.cos(angle) * (dist + wobble);
        const py = y + Math.sin(angle) * (dist + wobble);
        const alpha = fade * (1 - life) * (0.24 + seededRandom(i + 368.3) * 0.36);

        if (i % 2 === 0) {
            drawSpark(ctx, px, py, angle, gridSize * (0.12 + seededRandom(i + 371.4) * 0.22) * (1 - life), secondaryColor, alpha, gridSize * 0.01);
        } else {
            drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(i + 374.1) * 0.026), color, alpha, secondaryColor);
        }
    }

    ctx.restore();
};

export const renderIceShard = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const currentX = startX + (endX - startX) * progress;
    const currentY = startY + (endY - startY) * progress;

    ctx.save();

    if (progress < 0.9) {
        // Flying Shard
        ctx.translate(currentX, currentY);
        const angle = Math.atan2(endY - startY, endX - startX);
        ctx.rotate(angle);

        ctx.fillStyle = params.color || '#e0ffff'; // Light Cyan
        ctx.shadowColor = '#00bfff';
        ctx.shadowBlur = 5;

        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-10, 5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, -5);
        ctx.closePath();
        ctx.fill();

        // Trail
        ctx.strokeStyle = 'rgba(224, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-30, 0);
        ctx.stroke();

        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 18; i++) {
            const life = (progress * 1.4 + seededRandom(i + 380.4)) % 1;
            const px = -10 - life * gridSize * (0.35 + seededRandom(i + 386.2) * 0.45);
            const py = (seededRandom(i + 392.6) - 0.5) * gridSize * 0.32;

            drawGlowParticle(ctx, px, py, gridSize * 0.05 * (1 - life), params.color || '#e0ffff', 0.52 * (1 - life), '#ffffff');
        }
    } else {
        // Shatter Impact
        const impactProgress = (progress - 0.9) / 0.1;
        ctx.translate(endX, endY);

        const pieces = 6;
        ctx.fillStyle = params.color || '#e0ffff';
        ctx.globalAlpha = 1 - impactProgress;

        for (let i = 0; i < pieces; i++) {
            const angle = (i / pieces) * Math.PI * 2;
            const dist = 20 * impactProgress;

            ctx.save();
            ctx.translate(Math.cos(angle) * dist, Math.sin(angle) * dist);
            ctx.rotate(angle + impactProgress * 2);
            ctx.fillRect(-3, -3, 6, 6);
            ctx.restore();
        }

        drawParticleBurst(ctx, {
            x: 0,
            y: 0,
            progress: impactProgress,
            count: 18,
            radius: gridSize * 0.75,
            color: params.color || '#e0ffff',
            secondaryColor: '#ffffff',
            seed: 401,
            size: gridSize * 0.04,
            alpha: 0.8
        });
    }

    ctx.restore();
};

export const renderArcaneOrb = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const currentX = startX + (endX - startX) * progress;
    const currentY = startY + (endY - startY) * progress;

    const angle = Math.atan2(endY - startY, endX - startX);
    const normal = angle + Math.PI / 2;
    const seedBase = startX * 0.31 + startY * 0.47 + endX * 0.59 + endY * 0.71;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    drawGlowParticle(ctx, currentX, currentY, gridSize * 0.18, params.color || '#ff00ff', 0.9, params.secondaryColor || '#00ffff');
    drawGlowParticle(ctx, currentX, currentY, gridSize * 0.075, params.secondaryColor || '#00ffff', 1, '#ffffff');

    // Orbiting particles
    const orbitSpeed = progress * 20;
    for(let i=0; i<3; i++) {
        const angle = orbitSpeed + (i * (Math.PI * 2 / 3));
        const dist = 12;
        const ox = currentX + Math.cos(angle) * dist;
        const oy = currentY + Math.sin(angle) * dist;

        ctx.fillStyle = params.secondaryColor || '#00ffff';
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI*2);
        ctx.fill();
    }

    for (let i = 0; i < 34; i++) {
        const lag = 0.025 + seededRandom(seedBase + i * 3.7) * 0.28;
        const t = Math.max(0, progress - lag);
        const trailX = startX + (endX - startX) * t + Math.cos(normal) * (seededRandom(seedBase + i * 5.2) - 0.5) * gridSize * 0.34;
        const trailY = startY + (endY - startY) * t + Math.sin(normal) * (seededRandom(seedBase + i * 5.2) - 0.5) * gridSize * 0.34 + Math.sin(i + progress * 9) * gridSize * 0.05;
        const alpha = (1 - lag * 2.5) * (0.38 + Math.sin(progress * 8 + i) * 0.22);

        drawGlowParticle(ctx, trailX, trailY, gridSize * (0.028 + seededRandom(seedBase + i * 6.8) * 0.045), params.color || '#ff00ff', alpha, params.secondaryColor || '#00ffff');
        if (i % 6 === 0) {
            drawSpark(ctx, trailX, trailY, angle + (seededRandom(seedBase + i * 8.1) - 0.5) * 0.9, gridSize * 0.18, params.secondaryColor || '#00ffff', alpha * 0.7, 1);
        }
    }

    if (progress > 0.86) {
        drawParticleBurst(ctx, {
            x: endX,
            y: endY,
            progress: (progress - 0.86) / 0.14,
            count: 18,
            radius: gridSize * 0.75,
            color: params.color || '#ff00ff',
            secondaryColor: params.secondaryColor || '#00ffff',
            seed: seedBase + 900,
            size: gridSize * 0.035,
            alpha: 0.75
        });
    }

    ctx.restore();
};

export const renderMeteorFall = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    // Meteor falls from top right to bottom left
    const startX = x + gridSize * 3;
    const startY = y - gridSize * 5;

    const currentX = startX + (x - startX) * progress;
    const currentY = startY + (y - startY) * progress;

    ctx.save();

    if (progress < 1) {
        // Trail
        const trailLen = 50;
        const angle = Math.atan2(y - startY, x - startX);

        const grad = ctx.createLinearGradient(currentX, currentY, currentX - Math.cos(angle)*trailLen, currentY - Math.sin(angle)*trailLen);
        grad.addColorStop(0, params.color || '#ff4500');
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.lineWidth = 20;
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(currentX, currentY);
        ctx.lineTo(currentX - Math.cos(angle)*trailLen, currentY - Math.sin(angle)*trailLen);
        ctx.stroke();

        // Head
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(currentX, currentY, 15, 0, Math.PI*2);
        ctx.fill();

        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 42; i++) {
            const life = (progress * 2 + seededRandom(i + 460.3)) % 1;
            const px = currentX - Math.cos(angle) * trailLen * life * (0.7 + seededRandom(i + 466.5) * 0.65);
            const py = currentY - Math.sin(angle) * trailLen * life * (0.7 + seededRandom(i + 472.9) * 0.65) + life * gridSize * 0.35;
            const emberAlpha = (1 - life) * 0.7;

            drawGlowParticle(ctx, px, py, gridSize * (0.04 + seededRandom(i + 478.1) * 0.08), params.color || '#ff4500', emberAlpha, '#fff3b0');
        }
    }

    // Impact explosion at end
    if (progress > 0.8) {
        const impactProgress = (progress - 0.8) / 0.2;
        ctx.globalAlpha = 1 - impactProgress;
        ctx.fillStyle = params.color || '#ff4500';
        ctx.beginPath();
        ctx.arc(x, y, gridSize * 2 * impactProgress, 0, Math.PI*2);
        ctx.fill();
        drawParticleBurst(ctx, {
            x,
            y,
            progress: impactProgress,
            count: 46,
            radius: gridSize * 2.4,
            color: params.color || '#ff4500',
            secondaryColor: params.secondaryColor || '#ffd166',
            seed: 500,
            size: gridSize * 0.07,
            gravity: gridSize * 0.25,
            alpha: 0.95
        });
    }

    ctx.restore();
};

export const renderDarknessCloud = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = (params.radius || 3) * gridSize;
    const radius = maxRadius * (params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : 1));

    const opacity = params.persistent ? 1 : (progress > 0.7 ? (1 - progress) / 0.3 : 1);

    ctx.save();

    // Dark smoky puffs
    const puffs = 12;
    for (let i = 0; i < puffs; i++) {
        const angle = (i / puffs) * Math.PI * 2 + loopPhase(progress, 1 + (i % 2));
        const dist = radius * (0.25 + seededRandom(i + 527.8) * 0.65);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        const puffSize = radius * (0.28 + seededRandom(i + 533.1) * 0.42);

        const grad = ctx.createRadialGradient(px, py, 0, px, py, puffSize);
        grad.addColorStop(0, `rgba(50, 0, 50, ${opacity * 0.8})`); // Dark purple center
        grad.addColorStop(1, `rgba(0, 0, 0, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, puffSize, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let i = 0; i < 36; i++) {
        const life = loopLife(progress, seededRandom(i + 540.9), 1 + (i % 2));
        const angle = seededRandom(i + 546.4) * Math.PI * 2 + loopPhase(progress);
        const dist = radius * (0.25 + life * 0.85);
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;

        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(i + 552.7) * 0.07), params.secondaryColor || '#2d153f', opacity * Math.sin(life * Math.PI) * 0.35, '#08040d');
    }

    // Core darkness
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
    grad.addColorStop(1, `rgba(20, 0, 20, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderBoneSpirit = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;
    const color = params.color || '#52d273';
    const secondaryColor = params.secondaryColor || '#d9f99d';
    const boneColor = params.boneColor || '#eef8dc';
    const shadowColor = params.shadowColor || '#07120a';
    const angle = Math.atan2(endY - startY, endX - startX);
    const travel = clamp01(progress / 0.78);
    const impactProgress = clamp01((progress - 0.7) / 0.3);
    const easedTravel = travel * travel * (3 - 2 * travel);
    const fade = progress > 0.88 ? Math.max(0, (1 - progress) / 0.12) : 1;

    const currentX = startX + (endX - startX) * easedTravel;
    const currentY = startY + (endY - startY) * easedTravel;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 18; i++) {
        const seed = i * 8.4 + 555.5;
        const life = (progress * 0.7 + seededRandom(seed)) % 1;
        const drift = gridSize * (0.5 + seededRandom(seed + 1.8) * 2.2) * life;
        const side = (seededRandom(seed + 4.1) - 0.5) * gridSize * life;
        const px = currentX - Math.cos(angle) * drift + Math.cos(angle + Math.PI / 2) * side;
        const py = currentY - Math.sin(angle) * drift + Math.sin(angle + Math.PI / 2) * side;
        const puffRadius = gridSize * (0.12 + seededRandom(seed + 7.6) * 0.18) * (1 - life * 0.28);
        const puff = ctx.createRadialGradient(px, py, 0, px, py, puffRadius);
        puff.addColorStop(0, colorWithAlpha(shadowColor, fade * (1 - life) * 0.44));
        puff.addColorStop(1, colorWithAlpha(shadowColor, 0));
        ctx.fillStyle = puff;
        ctx.beginPath();
        ctx.arc(px, py, puffRadius, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < 56; i++) {
        const seed = i * 7.17 + 570.2;
        const life = (progress * (1.2 + seededRandom(seed) * 0.8) + seededRandom(seed + 2.4)) % 1;
        const drift = gridSize * (0.75 + seededRandom(seed + 4.8) * 2.55) * life;
        const side = (seededRandom(seed + 8.2) - 0.5) * gridSize * (0.36 + life * 1.05);
        const wave = Math.sin(progress * 12 + i) * gridSize * 0.12;
        const px = currentX - Math.cos(angle) * drift + Math.cos(angle + Math.PI / 2) * (side + wave);
        const py = currentY - Math.sin(angle) * drift + Math.sin(angle + Math.PI / 2) * (side + wave);
        const alpha = fade * (1 - life) * (0.28 + seededRandom(seed + 11.3) * 0.62);

        drawGlowParticle(
            ctx,
            px,
            py,
            gridSize * (0.032 + seededRandom(seed + 14.9) * 0.07) * (1 - life * 0.35),
            i % 5 === 0 ? boneColor : color,
            alpha,
            secondaryColor
        );

        if (i % 7 === 0) {
            drawSpark(ctx, px, py, angle + Math.PI + (seededRandom(seed + 18.6) - 0.5) * 0.9, gridSize * (0.12 + seededRandom(seed + 20.2) * 0.22), boneColor, alpha * 0.75, gridSize * 0.012);
        }
    }

    ctx.translate(currentX, currentY);
    ctx.rotate(Math.sin(progress * Math.PI * 6) * 0.04);
    ctx.scale(1.52, 1.52);
    ctx.globalAlpha = fade;

    const s = gridSize;
    const pulse = 0.86 + Math.sin(progress * Math.PI * 10) * 0.2;
    drawGlowParticle(ctx, 0, -s * 0.03, s * 0.58 * pulse, color, 0.22 * fade, secondaryColor);

    const inEye = (x, y, side) => (((x - side * 0.15) / 0.105) ** 2 + ((y + 0.12) / 0.12) ** 2) < 1;
    const inNose = (x, y) => y > 0.02 && y < 0.2 && Math.abs(x) < (0.085 - y * 0.22);
    const inSkull = (x, y) => {
        const cranium = (x / 0.43) ** 2 + ((y + 0.15) / 0.43) ** 2 < 1;
        const cheek = y > -0.06 && y < 0.18 && Math.abs(x) < 0.34 - y * 0.2;
        const jaw = y >= 0.14 && y < 0.46 && Math.abs(x) < 0.28 - (y - 0.14) * 0.38;
        return cranium || cheek || jaw;
    };

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 190; i++) {
        const seed = i * 9.73 + 620.1;
        const x = -0.48 + seededRandom(seed) * 0.96;
        const y = -0.55 + seededRandom(seed + 2.6) * 1.08;
        if (!inSkull(x, y) || inEye(x, y, -1) || inEye(x, y, 1) || inNose(x, y)) continue;

        const shimmer = 0.72 + Math.sin(progress * 12 + i * 0.8) * 0.18;
        const edge = Math.abs(x) > 0.32 || y < -0.42 || y > 0.34;
        const px = x * s + Math.sin(progress * 9 + i) * s * 0.008;
        const py = y * s + Math.cos(progress * 7 + i * 1.3) * s * 0.008;
        const size = s * (edge ? 0.038 : 0.031) * (0.78 + seededRandom(seed + 5.2) * 0.55);
        const alpha = fade * shimmer * (edge ? 0.96 : 0.76);

        drawGlowParticle(ctx, px, py, size, i % 6 === 0 ? secondaryColor : boneColor, alpha, '#ffffff');
    }

    for (let ring = 0; ring < 72; ring++) {
        const t = ring / 72;
        const topHalf = t < 0.64;
        const a = topHalf ? (Math.PI * 1.1 + t / 0.64 * Math.PI * 1.8) : ((t - 0.64) / 0.36 * Math.PI * 2);
        const rx = topHalf ? 0.43 : 0.24;
        const ry = topHalf ? 0.43 : 0.18;
        const cy = topHalf ? -0.15 : 0.25;
        const px = Math.cos(a) * rx * s;
        const py = (cy + Math.sin(a) * ry) * s;
        drawGlowParticle(ctx, px, py, s * 0.03, boneColor, fade * 0.86, secondaryColor);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorWithAlpha(shadowColor, 0.94 * fade);
    ctx.beginPath();
    ctx.ellipse(-s * 0.15, -s * 0.12, s * 0.11, s * 0.13, -0.18, 0, Math.PI * 2);
    ctx.ellipse(s * 0.15, -s * 0.12, s * 0.11, s * 0.13, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.035);
    ctx.lineTo(-s * 0.07, s * 0.2);
    ctx.lineTo(s * 0.07, s * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    drawGlowParticle(ctx, -s * 0.15, -s * 0.12, s * 0.05, color, 0.38 * fade, secondaryColor);
    drawGlowParticle(ctx, s * 0.15, -s * 0.12, s * 0.05, color, 0.38 * fade, secondaryColor);

    for (let i = 0; i < 7; i++) {
        const x = (-0.15 + i * 0.05) * s;
        for (let j = 0; j < 3; j++) {
            const y = (0.245 + j * 0.055) * s;
            drawGlowParticle(ctx, x + Math.sin(progress * 8 + i + j) * s * 0.004, y, s * 0.025, boneColor, fade * 0.88, '#ffffff');
        }
    }

    ctx.restore();

    if (impactProgress > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const impactFade = Math.sin(impactProgress * Math.PI);
        const ringRadius = gridSize * (0.45 + impactProgress * 1.35);

        ctx.strokeStyle = colorWithAlpha(secondaryColor, impactFade * 0.65);
        ctx.lineWidth = gridSize * (0.07 * (1 - impactProgress) + 0.012);
        ctx.beginPath();
        ctx.arc(endX, endY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        drawParticleBurst(ctx, {
            x: endX,
            y: endY,
            progress: impactProgress,
            count: 46,
            radius: gridSize * 1.75,
            color,
            secondaryColor: boneColor,
            seed: 680,
            size: gridSize * 0.045,
            stretch: 0.72,
            alpha: 0.82
        });

        for (let i = 0; i < 12; i++) {
            const shardAngle = angle + Math.PI + (i - 5.5) * 0.26;
            drawSpark(ctx, endX, endY, shardAngle, gridSize * (0.45 + impactFade * 0.55), boneColor, impactFade * 0.76, gridSize * 0.02);
        }
        ctx.restore();
    }
};
