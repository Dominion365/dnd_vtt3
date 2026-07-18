import { colorWithAlpha, drawGlowParticle, drawSpark, seededRandom } from './ParticleUtils.js';

export const renderLaserBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const fromX = params.fromX * gridSize + offsetX;
    const fromY = params.fromY * gridSize + offsetY;
    const toX = params.toX * gridSize + offsetX;
    const toY = params.toY * gridSize + offsetY;
    const opacity = progress < 0.2 ? progress / 0.2 : 1 - ((progress - 0.2) / 0.8);

    const color = params.color || '#00ffff';
    const coreColor = params.coreColor || '#ffffff';

    ctx.save();

    ctx.strokeStyle = colorWithAlpha(color, opacity * 0.3);
    ctx.lineWidth = (params.width || 3) * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(color, opacity);
    ctx.lineWidth = params.width || 3;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(coreColor, opacity);
    ctx.lineWidth = (params.width || 3) * 0.5;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    const angle = Math.atan2(toY - fromY, toX - fromX);
    const normal = angle + Math.PI / 2;
    const length = Math.hypot(toX - fromX, toY - fromY);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 28; i++) {
        const life = (progress * 1.6 + seededRandom(i + 600.2)) % 1;
        const along = length * life;
        const jitter = (seededRandom(i + 606.4) - 0.5) * gridSize * 0.32;
        const px = fromX + Math.cos(angle) * along + Math.cos(normal) * jitter;
        const py = fromY + Math.sin(angle) * along + Math.sin(normal) * jitter;

        drawGlowParticle(ctx, px, py, gridSize * (0.035 + seededRandom(i + 612.9) * 0.045), color, opacity * (1 - life * 0.35), coreColor);
    }

    ctx.restore();
};

export const renderDrainBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    // Particles flowing from source to target (reversed for drain logic if needed)
    // Params passed are: from target TO caster

    const particles = 38;
    ctx.save();
    ctx.fillStyle = params.color;

    for(let i=0; i<particles; i++) {
        const pOffset = (progress + (i/particles)) % 1;
        const curX = startX + (endX - startX) * pOffset;
        const curY = startY + (endY - startY) * pOffset;

        // Add some spiral
        const orthoAngle = Math.atan2(endY - startY, endX - startX) + Math.PI/2;
        const spiralAmp = Math.sin(pOffset * Math.PI * 4 + i * 0.7) * gridSize * (0.12 + seededRandom(i + 620.3) * 0.18);

        const sx = curX + Math.cos(orthoAngle) * spiralAmp;
        const sy = curY + Math.sin(orthoAngle) * spiralAmp;

        drawGlowParticle(ctx, sx, sy, gridSize * (0.045 + seededRandom(i + 626.7) * 0.055) * (1 - Math.abs(0.5 - pOffset) * 0.7), params.color || '#8b0000', 0.72, params.secondaryColor || '#ef4444');
    }
    ctx.restore();
};

export const renderChaosBeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    const opacity = 1 - progress;

    ctx.save();

    // Zig zag lightning style
    const segments = 10;
    const dx = endX - startX;
    const dy = endY - startY;

    ctx.beginPath();
    ctx.moveTo(startX, startY);

    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const cx = startX + dx * t;
        const cy = startY + dy * t;

        // Random offset based on time to make it crackle
        const offsetAmount = 20 * opacity;
        const offsetX = (seededRandom(i + progress * 30) - 0.5) * offsetAmount;
        const offsetY = (seededRandom(i + progress * 40 + 12) - 0.5) * offsetAmount;

        ctx.lineTo(cx + offsetX, cy + offsetY);
    }

    ctx.lineTo(endX, endY);

    // Colors cycle through spectrum
    const hue = (progress * 360 * 2) % 360;
    ctx.strokeStyle = `hsla(${hue}, 100%, 50%, ${opacity})`;
    ctx.lineWidth = 4;
    ctx.shadowBlur = 10;
    ctx.shadowColor = `hsla(${hue}, 100%, 70%, ${opacity})`;
    ctx.stroke();

    // Core white line
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let i = 0; i < 26; i++) {
        const t = seededRandom(i + 650.1);
        const px = startX + dx * t;
        const py = startY + dy * t;
        const sparkAngle = Math.atan2(dy, dx) + (seededRandom(i + 656.5) - 0.5) * Math.PI;
        drawSpark(ctx, px, py, sparkAngle, gridSize * (0.18 + seededRandom(i + 662.8) * 0.35), `hsl(${(progress * 720 + i * 23) % 360}, 100%, 70%)`, opacity * 0.6, 1.4);
    }

    ctx.restore();
};

export const renderDisintegrateRay = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;
    const color = params.color || '#65a30d';
    const secondaryColor = params.secondaryColor || '#d9f99d';
    const dx = endX - startX;
    const dy = endY - startY;
    const angle = Math.atan2(dy, dx);
    const normal = angle + Math.PI / 2;
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const charge = clamp(progress / 0.2);
    const reveal = clamp((progress - 0.1) / 0.18);
    const impact = clamp((progress - 0.26) / 0.32);
    const dissolve = clamp((progress - 0.36) / 0.48);
    const fade = progress > 0.88 ? (1 - progress) / 0.12 : 1;
    const opacity = Math.max(0, fade);
    const rayEndX = startX + dx * reveal;
    const rayEndY = startY + dy * reveal;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    if (progress < 0.34) {
        const chargePulse = Math.sin(charge * Math.PI);
        const chargeRadius = gridSize * (0.28 + charge * 0.58);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, (1 - reveal * 0.4) * chargePulse * 0.54);
        ctx.lineWidth = gridSize * 0.032;
        ctx.beginPath();
        ctx.arc(startX, startY, chargeRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(color, chargePulse * 0.4);
        ctx.lineWidth = gridSize * 0.018;
        for (let i = 0; i < 10; i++) {
            const seed = i * 11.8 + 1680.2;
            const spokeAngle = angle + (seededRandom(seed) - 0.5) * Math.PI * 1.2;
            const inner = gridSize * (0.16 + seededRandom(seed + 1.9) * 0.12);
            const outer = chargeRadius * (0.76 + seededRandom(seed + 3.4) * 0.32);
            ctx.beginPath();
            ctx.moveTo(startX + Math.cos(spokeAngle) * inner, startY + Math.sin(spokeAngle) * inner);
            ctx.lineTo(startX + Math.cos(spokeAngle) * outer, startY + Math.sin(spokeAngle) * outer);
            ctx.stroke();
        }
    }

    if (reveal > 0) {
        ctx.strokeStyle = colorWithAlpha(color, opacity * 0.48);
        ctx.lineWidth = gridSize * 0.24;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(rayEndX, rayEndY);
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha('#ecfccb', opacity * 0.8);
        ctx.lineWidth = gridSize * 0.07;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(rayEndX, rayEndY);
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity);
        ctx.lineWidth = gridSize * 0.024;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(rayEndX, rayEndY);
        ctx.stroke();

        for (let i = 1; i < 9; i++) {
            const t = (i / 9) * reveal;
            const seed = i * 18.7 + 1720.6;
            const centerX = startX + dx * t;
            const centerY = startY + dy * t;
            const fork = gridSize * (0.12 + seededRandom(seed) * 0.24);
            const side = seededRandom(seed + 1.8) > 0.5 ? 1 : -1;
            drawSpark(ctx, centerX, centerY, normal + (side < 0 ? Math.PI : 0), fork, secondaryColor, opacity * (0.28 + seededRandom(seed + 3.2) * 0.28), gridSize * 0.012);
        }
    }

    for (let i = 0; i < 58; i++) {
        const seed = i * 9.6 + 1710.5;
        const t = seededRandom(seed) * reveal;
        const side = (seededRandom(seed + 2.2) - 0.5) * gridSize * 0.42 * (0.25 + t);
        const jitter = Math.sin(progress * 28 + i * 0.7) * gridSize * 0.05;
        const px = startX + dx * t + Math.cos(normal) * (side + jitter);
        const py = startY + dy * t + Math.sin(normal) * (side + jitter);
        const moteAlpha = opacity * reveal * (0.14 + seededRandom(seed + 4.8) * 0.38);
        drawGlowParticle(ctx, px, py, gridSize * (0.018 + seededRandom(seed + 5.4) * 0.046), i % 5 === 0 ? secondaryColor : color, moteAlpha, secondaryColor);
    }

    if (impact > 0) {
        const impactFlash = Math.sin(Math.min(1, impact * 1.2) * Math.PI);
        const targetRadius = gridSize * (0.52 + impact * 0.7);

        ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * impactFlash * 0.75);
        ctx.lineWidth = gridSize * 0.04;
        ctx.beginPath();
        ctx.arc(endX, endY, targetRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = colorWithAlpha(color, opacity * 0.44 * (1 - dissolve * 0.55));
        ctx.lineWidth = gridSize * 0.028;
        for (let i = 0; i < 14; i++) {
            const seed = i * 13.2 + 1760.4;
            const crackAngle = seededRandom(seed) * Math.PI * 2;
            const inner = gridSize * (0.1 + seededRandom(seed + 1.5) * 0.18);
            const outer = gridSize * (0.42 + seededRandom(seed + 2.9) * 0.42) * (0.7 + impact * 0.45);
            ctx.beginPath();
            ctx.moveTo(endX + Math.cos(crackAngle) * inner, endY + Math.sin(crackAngle) * inner);
            ctx.lineTo(endX + Math.cos(crackAngle) * outer, endY + Math.sin(crackAngle) * outer);
            ctx.stroke();
        }

        for (let i = 0; i < 96; i++) {
            const seed = i * 6.4 + 1780.1;
            const localDelay = seededRandom(seed) * 0.22;
            const dustLife = clamp((dissolve - localDelay) / 0.78);
            if (dustLife <= 0) continue;
            const sprayAngle = angle + Math.PI + (seededRandom(seed + 2.1) - 0.5) * Math.PI * 1.8;
            const shell = Math.sqrt(seededRandom(seed + 3.9));
            const originX = endX + Math.cos(sprayAngle) * gridSize * shell * 0.35;
            const originY = endY + Math.sin(sprayAngle) * gridSize * shell * 0.35;
            const dist = gridSize * dustLife * (0.35 + seededRandom(seed + 4.7) * 1.75);
            const curl = Math.sin(dustLife * Math.PI * 2 + seed) * gridSize * 0.18;
            const px = originX + Math.cos(sprayAngle) * dist + Math.cos(normal) * curl;
            const py = originY + Math.sin(sprayAngle) * dist + Math.sin(normal) * curl;
            const dustAlpha = opacity * Math.sin(dustLife * Math.PI) * (0.24 + seededRandom(seed + 6.8) * 0.54);
            drawGlowParticle(ctx, px, py, gridSize * (0.02 + seededRandom(seed + 8.3) * 0.06), i % 4 === 0 ? secondaryColor : color, dustAlpha, '#ecfccb');
        }

        ctx.fillStyle = colorWithAlpha('#020501', opacity * dissolve * 0.28);
        ctx.beginPath();
        ctx.arc(endX, endY, gridSize * (0.36 + dissolve * 0.18), 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = colorWithAlpha('#ecfccb', opacity * (1 - dissolve) * 0.7);
        ctx.lineWidth = gridSize * 0.022;
        ctx.beginPath();
        ctx.arc(endX, endY, gridSize * (0.2 + impact * 0.98), 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
};
