import { colorWithAlpha, drawGlowParticle, drawParticleBurst, drawSpark, loopLife, seededRandom } from './ParticleUtils.js';

export const renderGroundEffect = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const cx = params.x * gridSize + offsetX;
    const cy = params.y * gridSize + offsetY;
    // Assuming x,y is center, but usually grid coords are top-left.
    // Let's treat x,y as center for area effects usually passed from GameBoard

    const alpha = params.persistent ? 1 : (progress < 0.2 ? progress/0.2 : (progress > 0.8 ? (1-progress)/0.2 : 1));

    ctx.save();
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = params.color;

    // Draw random bubbling/shifting shapes in the area
    // Simple rect for now
    const w = params.width * gridSize;
    const h = params.height * gridSize;

    ctx.fillRect(cx - w/2, cy - h/2, w, h);

    // Particles rising
    ctx.globalAlpha = alpha;
    const particleCount = 10;
    for(let i=0; i<particleCount; i++) {
        // Deterministic random based on time
        const seed = i * 100;
        const px = (cx - w/2) + seededRandom(seed + 1.3) * w;
        const py = (cy - h/2) + loopLife(progress, seededRandom(seed + 4.7), 1) * h;

        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI*2);
        ctx.fillStyle = params.secondaryColor || '#ffffff';
        ctx.fill();
    }

    ctx.restore();
};

export const renderGreaseSlick = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const width = (params.width || 2) * gridSize;
    const height = (params.height || 2) * gridSize;

    ctx.save();
    ctx.globalAlpha = params.persistent ? 1 : (progress < 0.2 ? progress / 0.2 : (1 - progress * 0.1));

    // Oil slick
    ctx.translate(x, y);

    // Create a blobby shape
    ctx.fillStyle = 'rgba(20, 10, 5, 0.6)'; // Dark brown/black
    ctx.beginPath();
    ctx.ellipse(0, 0, width/2, height/2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent sheen
    const gradient = ctx.createRadialGradient(-width/4, -height/4, 0, 0, 0, width/2);
    gradient.addColorStop(0, 'rgba(255, 0, 255, 0.3)');
    gradient.addColorStop(0.3, 'rgba(0, 255, 255, 0.3)');
    gradient.addColorStop(0.6, 'rgba(255, 255, 0, 0.3)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 28; i++) {
         const life = loopLife(progress, seededRandom(i + 3.2), 1 + (i % 2));
         const bx = (seededRandom(i + 8.4) - 0.5) * width * 0.82;
         const by = (seededRandom(i + 13.6) - 0.5) * height * 0.82;
         const pulse = Math.sin((life + seededRandom(i + 18.9)) * Math.PI);

         drawGlowParticle(ctx, bx, by, gridSize * (0.025 + pulse * 0.05), i % 3 === 0 ? '#67e8f9' : '#f0abfc', 0.26 * pulse, '#ffffff');
    }

    ctx.restore();
};

export const renderAcidSplatter = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = gridSize * 0.8;
    const color = params.color || '#7fff00';
    const secondaryColor = params.secondaryColor || '#faff00';
    const hasProjectile = params.fromX !== undefined && params.fromY !== undefined;
    const impactProgress = hasProjectile ? Math.max(0, Math.min(1, (progress - 0.42) / 0.58)) : progress;
    const travelProgress = hasProjectile ? Math.min(1, progress / 0.5) : 1;
    const opacity = 1 - impactProgress * 0.82;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (hasProjectile && progress < 0.62) {
        const startX = params.fromX * gridSize + offsetX;
        const startY = params.fromY * gridSize + offsetY;
        const arc = Math.sin(travelProgress * Math.PI) * gridSize * 0.34;
        const currentX = startX + (x - startX) * travelProgress;
        const currentY = startY + (y - startY) * travelProgress - arc;
        const angle = Math.atan2(y - startY, x - startX);

        ctx.fillStyle = colorWithAlpha(color, 0.78);
        ctx.beginPath();
        ctx.arc(currentX, currentY, gridSize * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colorWithAlpha(secondaryColor, 0.9);
        ctx.beginPath();
        ctx.arc(currentX + Math.cos(angle) * gridSize * 0.035, currentY + Math.sin(angle) * gridSize * 0.035, gridSize * 0.04, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 8; i++) {
            const seed = i * 8.3 + 72.4;
            const life = (travelProgress * 1.2 + seededRandom(seed)) % 1;
            const back = life * gridSize * (0.28 + seededRandom(seed + 2.2) * 0.55);
            const side = (seededRandom(seed + 4.7) - 0.5) * gridSize * 0.3 * life;
            const px = currentX - Math.cos(angle) * back + Math.cos(angle + Math.PI / 2) * side;
            const py = currentY - Math.sin(angle) * back + Math.sin(angle + Math.PI / 2) * side;
            ctx.fillStyle = colorWithAlpha(color, (1 - life) * 0.38);
            ctx.beginPath();
            ctx.arc(px, py, gridSize * (0.014 + seededRandom(seed + 6.4) * 0.024), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    if (impactProgress <= 0) {
        ctx.restore();
        return;
    }

    ctx.globalAlpha = opacity;

    // Main splat
    const splatSize = size * (0.35 + impactProgress * 0.92);
    ctx.fillStyle = colorWithAlpha(color, 0.5 * opacity);

    // Draw amorphous shape
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const wobble = 0.72 + seededRandom(i * 11.8 + 35.2) * 0.44 + Math.sin(impactProgress * 10 + i) * 0.08;
        const px = x + Math.cos(angle) * splatSize * 0.48 * wobble;
        const py = y + Math.sin(angle) * splatSize * 0.36 * wobble;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = colorWithAlpha(secondaryColor, 0.42 * opacity);
    ctx.lineWidth = gridSize * 0.026;
    ctx.beginPath();
    ctx.arc(x, y, splatSize * 0.42, 0, Math.PI * 2);
    ctx.stroke();

    // Satellite droplets
    const droplets = 12;
    for (let i = 0; i < droplets; i++) {
        const angle = seededRandom(i + 30.2) * Math.PI * 2 + impactProgress * 0.8;
        const dist = splatSize * (0.25 + impactProgress * (0.45 + seededRandom(i + 35.8) * 0.82));
        const dropletSize = size * (0.025 + seededRandom(i + 41.6) * 0.055) * (1 - impactProgress * 0.55);

        const dx = x + Math.cos(angle) * dist;
        const dy = y + Math.sin(angle) * dist * 0.72;

        ctx.fillStyle = colorWithAlpha(i % 4 === 0 ? secondaryColor : color, opacity * 0.68);
        ctx.beginPath();
        ctx.arc(dx, dy, dropletSize * 1.2, 0, Math.PI * 2);
        ctx.fill();
        if (i % 6 === 0) {
            drawSpark(ctx, x, y, angle, gridSize * (0.22 + seededRandom(i + 47.7) * 0.32), secondaryColor, opacity * 0.32, gridSize * 0.01);
        }
    }

    // Bubbles
    if (impactProgress < 0.86) {
        ctx.fillStyle = `rgba(245, 255, 190, ${0.46 * opacity})`;
        const bubbleCount = 6;
        for (let i = 0; i < bubbleCount; i++) {
            const bx = x + Math.sin(i * 5 + impactProgress * 10) * size * (0.1 + seededRandom(i + 52.7) * 0.36);
            const by = y + Math.cos(i * 5 + impactProgress * 10) * size * (0.1 + seededRandom(i + 58.2) * 0.32);
            ctx.beginPath();
            ctx.arc(bx, by, size * (0.018 + seededRandom(i + 63.9) * 0.032) * (1 - impactProgress * 0.6), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

export const renderIceFall = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 4) * gridSize;
    const color = params.color || '#aaddff';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const stormAlpha = progress < 0.12 ? progress / 0.12 : (progress > 0.9 ? Math.max(0, (1 - progress) / 0.1) : 1);
    const heavy = params.previewQuality === 'high';

    // Falling shards
    const shards = heavy
        ? Math.max(28, Math.round((params.radius || 4) * 8))
        : Math.max(18, Math.round((params.radius || 4) * 5));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const frostWash = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius * 1.08);
    frostWash.addColorStop(0, `rgba(215, 245, 255, ${0.08 * stormAlpha})`);
    frostWash.addColorStop(0.65, `rgba(105, 205, 255, ${0.045 * stormAlpha})`);
    frostWash.addColorStop(1, 'rgba(105, 205, 255, 0)');
    ctx.fillStyle = frostWash;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.08, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < shards; i++) {
        const seed = i * 1337;
        const delay = seededRandom(seed + 2.2) * 0.48;
        const localProgress = (progress - delay) / 0.48;

        if (localProgress >= 0 && localProgress <= 1) {
            // Fall from above
            const endAngle = seededRandom(seed + 5.4) * Math.PI * 2;
            const endDist = Math.sqrt(seededRandom(seed + 8.8)) * radius * 0.95;
            const endX = x + Math.cos(endAngle) * endDist;
            const endY = y + Math.sin(endAngle) * endDist * 0.78;
            const startX = endX - gridSize * (0.35 + seededRandom(seed + 11.2) * 0.55);
            const startY = endY - gridSize * (2.1 + seededRandom(seed + 14.6) * 1.1);
            const fall = localProgress * localProgress * (3 - 2 * localProgress);
            const currentX = startX + (endX - startX) * fall + Math.sin(localProgress * Math.PI) * gridSize * 0.12;
            const currentY = startY + (endY - startY) * fall;
            const fallAngle = Math.atan2(endY - startY, endX - startX);
            const shardLength = gridSize * (0.32 + seededRandom(seed + 17.9) * 0.28);
            const shardWidth = gridSize * (0.055 + seededRandom(seed + 20.3) * 0.035);
            const shardAlpha = stormAlpha * Math.max(0.18, 1 - localProgress * 0.58);

            ctx.globalAlpha = shardAlpha;
            ctx.fillStyle = color;
            ctx.shadowColor = secondaryColor;
            ctx.shadowBlur = gridSize * 0.14;

            ctx.beginPath();
            ctx.moveTo(currentX + Math.cos(fallAngle) * shardLength * 0.55, currentY + Math.sin(fallAngle) * shardLength * 0.55);
            ctx.lineTo(
                currentX - Math.cos(fallAngle) * shardLength * 0.45 + Math.cos(fallAngle + Math.PI / 2) * shardWidth,
                currentY - Math.sin(fallAngle) * shardLength * 0.45 + Math.sin(fallAngle + Math.PI / 2) * shardWidth
            );
            ctx.lineTo(
                currentX - Math.cos(fallAngle) * shardLength * 0.45 - Math.cos(fallAngle + Math.PI / 2) * shardWidth,
                currentY - Math.sin(fallAngle) * shardLength * 0.45 - Math.sin(fallAngle + Math.PI / 2) * shardWidth
            );
            ctx.closePath();
            ctx.fill();

            if (i % 3 === 0) {
                drawSpark(ctx, currentX, currentY, fallAngle + Math.PI, gridSize * 0.2, secondaryColor, shardAlpha * 0.34, gridSize * 0.008);
            }

            // Impact
            if (localProgress > 0.76 && (heavy || i % 2 === 0)) {
                const impactProgress = (localProgress - 0.76) / 0.24;
                const impactFade = Math.sin(impactProgress * Math.PI);
                const splashRadius = gridSize * (0.22 + impactProgress * (0.55 + seededRandom(seed + 23.1) * 0.28));

                ctx.globalAlpha = stormAlpha;
                ctx.shadowBlur = gridSize * 0.22;
                ctx.strokeStyle = `rgba(230, 250, 255, ${0.7 * impactFade})`;
                ctx.lineWidth = gridSize * (0.055 * (1 - impactProgress) + 0.01);
                ctx.beginPath();
                ctx.arc(endX, endY, splashRadius, 0, Math.PI * 2);
                ctx.stroke();

                drawParticleBurst(ctx, {
                    x: endX,
                    y: endY,
                    progress: impactProgress,
                    count: heavy ? 10 : 6,
                    radius: gridSize * 0.72,
                    color,
                    secondaryColor,
                    seed,
                    size: gridSize * 0.028,
                    stretch: 0.42,
                    gravity: gridSize * 0.06,
                    alpha: 0.72 * stormAlpha
                });

                for (let crack = 0; crack < (heavy ? 3 : 2); crack++) {
                    const crackSeed = seed + crack * 19.4;
                    const crackAngle = seededRandom(crackSeed) * Math.PI * 2;
                    const crackLength = gridSize * (0.24 + seededRandom(crackSeed + 3.7) * 0.38) * (1 - impactProgress * 0.18);
                    drawSpark(ctx, endX, endY, crackAngle, crackLength, secondaryColor, impactFade * 0.58 * stormAlpha, gridSize * 0.012);
                }

                for (let dust = 0; dust < (heavy ? 3 : 1); dust++) {
                    const dustSeed = seed + dust * 31.8;
                    const dustAngle = seededRandom(dustSeed) * Math.PI * 2;
                    const dustDist = splashRadius * (0.4 + seededRandom(dustSeed + 5.1) * 0.8);
                    const px = endX + Math.cos(dustAngle) * dustDist;
                    const py = endY + Math.sin(dustAngle) * dustDist * 0.55;
                    drawGlowParticle(ctx, px, py, gridSize * (0.028 + seededRandom(dustSeed + 7.9) * 0.036), secondaryColor, impactFade * 0.28 * stormAlpha, color);
                }
            }
        }
    }

    const snowCount = heavy ? 28 : 16;
    for (let i = 0; i < snowCount; i++) {
        const seed = i * 41.3 + 900.2;
        const life = (progress * (0.42 + seededRandom(seed) * 0.45) + seededRandom(seed + 2.1)) % 1;
        const angle = seededRandom(seed + 4.8) * Math.PI * 2;
        const dist = Math.sqrt(seededRandom(seed + 7.4)) * radius;
        const px = x + Math.cos(angle) * dist + Math.sin(progress * 4 + i) * gridSize * 0.08;
        const py = y + Math.sin(angle) * dist * 0.78 - life * gridSize * 0.35;
        drawGlowParticle(ctx, px, py, gridSize * (0.014 + seededRandom(seed + 9.9) * 0.025), secondaryColor, stormAlpha * (1 - life) * 0.28, color);
    }

    ctx.restore();
};
