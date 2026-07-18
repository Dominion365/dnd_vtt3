import { drawGlowParticle, drawParticleBurst, drawSpark, seededRandom } from './ParticleUtils.js';

export const renderGrenadeThrow = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.fromX + (params.toX - params.fromX) * progress;
    const y = params.fromY + (params.toY - params.fromY) * progress;
    const arc = Math.sin(progress * Math.PI) * params.arc;

    const canvasX = x * gridSize + offsetX;
    const canvasY = (y - arc * 5) * gridSize + offsetY;

    ctx.save();
    ctx.fillStyle = '#00ff00';
    ctx.strokeStyle = '#004400';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(canvasX, canvasY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(canvasX, y * gridSize + offsetY, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderExplosion = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = params.size * progress;
    const opacity = 1 - progress;
    const color = params.color || 'rgb(255, 100, 0)';
    const coreColor = params.coreColor || 'rgb(255, 255, 255)';

    ctx.save();

    const gradient1 = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient1.addColorStop(0, coreColor.replace('rgb', 'rgba').replace(')', `, ${opacity})`));
    gradient1.addColorStop(0.5, color.replace('rgb', 'rgba').replace(')', `, ${opacity * 0.8})`));
    gradient1.addColorStop(1, `rgba(0, 0, 0, 0)`);

    ctx.fillStyle = gradient1;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOutCubic = (value) => 1 - Math.pow(1 - clamp01(value), 3);
const easeOutBack = (value) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const t = clamp01(value) - 1;
    return 1 + c3 * t * t * t + c1 * t * t;
};

const hexToRgb = (hex, fallback = { r: 255, g: 80, b: 0 }) => {
    if (!hex || typeof hex !== 'string') return fallback;
    const normalized = hex.replace('#', '');
    if (normalized.length !== 6) return fallback;
    const value = parseInt(normalized, 16);
    if (Number.isNaN(value)) return fallback;
    return {
      r: (value >> 16) & 255,
      g: (value >> 8) & 255,
      b: value & 255
    };
};

const rgba = (color, alpha) => {
    const rgb = hexToRgb(color);
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
};

export const renderFireball = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const startX = (params.fromX ?? params.x) * gridSize + offsetX;
    const startY = (params.fromY ?? params.y) * gridSize + offsetY;
    const targetX = params.x * gridSize + offsetX;
    const targetY = params.y * gridSize + offsetY;
    const color = params.color || '#ff4500';
    const secondaryColor = params.secondaryColor || '#ffd700';
    const coreColor = params.coreColor || '#fff8c8';
    const radius = (params.radius || 4) * gridSize;
    const projectileEnd = params.fromX == null || params.fromY == null ? 0 : 0.34;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (projectileEnd > 0 && progress < projectileEnd) {
      const flight = easeOutCubic(progress / projectileEnd);
      const dx = targetX - startX;
      const dy = targetY - startY;
      const angle = Math.atan2(dy, dx);
      const currentX = startX + dx * flight;
      const currentY = startY + dy * flight - Math.sin(flight * Math.PI) * gridSize * 0.55;
      const headRadius = gridSize * (0.22 + flight * 0.16);

      for (let i = 0; i < 24; i++) {
        const t = i / 24;
        const tail = Math.max(0, flight - t * 0.055);
        const wave = Math.sin((flight * 9 + i * 1.7) * Math.PI) * gridSize * 0.08;
        const scatter = (seededRandom(i + 18.6) - 0.5) * gridSize * 0.42 * (1 - t);
        const px = startX + dx * tail - Math.cos(angle) * i * 1.2 + Math.sin(angle) * (wave + scatter);
        const py = startY + dy * tail - Math.sin(tail * Math.PI) * gridSize * 0.55 - Math.sin(angle) * i * 1.2 - Math.cos(angle) * (wave + scatter);
        const alpha = (1 - t) * (0.28 + seededRandom(i + 26.4) * 0.34);
        const size = headRadius * (0.32 + seededRandom(i + 31.1) * 0.72) * (1 - t * 0.52);

        drawGlowParticle(ctx, px, py, size * 1.7, i % 4 === 0 ? coreColor : secondaryColor, alpha, coreColor);
        if (i % 5 === 0) {
          drawSpark(ctx, px, py, angle + (seededRandom(i + 37.5) - 0.5) * 1.1, gridSize * (0.12 + seededRandom(i + 42.2) * 0.28), secondaryColor, alpha * 0.85, gridSize * 0.014);
        }
      }

      const head = ctx.createRadialGradient(currentX, currentY, 0, currentX, currentY, headRadius * 1.65);
      head.addColorStop(0, rgba(coreColor, 1));
      head.addColorStop(0.32, rgba(secondaryColor, 0.95));
      head.addColorStop(0.72, rgba(color, 0.7));
      head.addColorStop(1, 'rgba(255, 40, 0, 0)');
      ctx.fillStyle = head;
      ctx.shadowColor = secondaryColor;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(currentX, currentY, headRadius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      return;
    }

    const blastProgress = projectileEnd > 0
      ? clamp01((progress - projectileEnd) / (1 - projectileEnd))
      : progress;
    const bloom = easeOutBack(Math.min(blastProgress / 0.38, 1));
    const fade = clamp01((1 - blastProgress) / 0.62);
    const heat = Math.sin(blastProgress * Math.PI);
    const coreRadius = radius * (0.2 + bloom * 0.82);

    ctx.globalAlpha = Math.min(1, fade * 1.25);

    // Fast white-hot flash that makes the blast feel instantaneous.
    if (blastProgress < 0.18) {
      const flash = 1 - blastProgress / 0.18;
      const flashGradient = ctx.createRadialGradient(targetX, targetY, 0, targetX, targetY, radius * 1.1);
      flashGradient.addColorStop(0, rgba('#ffffff', flash * 0.9));
      flashGradient.addColorStop(0.35, rgba(coreColor, flash * 0.7));
      flashGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = flashGradient;
      ctx.beginPath();
      ctx.arc(targetX, targetY, radius * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground scorch under the fire, visible after the first burst.
    const scorchAlpha = clamp01((blastProgress - 0.12) / 0.45) * clamp01((1 - blastProgress) / 0.2);
    ctx.globalCompositeOperation = 'source-over';
    const scorch = ctx.createRadialGradient(targetX, targetY, 0, targetX, targetY, radius * 0.96);
    scorch.addColorStop(0, `rgba(20, 6, 0, ${0.36 * scorchAlpha})`);
    scorch.addColorStop(0.55, `rgba(70, 20, 0, ${0.22 * scorchAlpha})`);
    scorch.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = scorch;
    ctx.beginPath();
    ctx.arc(targetX, targetY, radius * 0.98, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';

    // Rolling outer lobes are now many smaller turbulent particles, not one smooth sphere.
    for (let i = 0; i < 48; i++) {
      const seed = i * 12.9898;
      const angle = seededRandom(seed + 2.2) * Math.PI * 2 + blastProgress * (1.1 + seededRandom(seed + 4.8) * 1.2);
      const wobble = 0.72 + Math.abs(Math.sin(seed + blastProgress * 8)) * 0.42;
      const shell = Math.pow(seededRandom(seed + 6.1), 0.42);
      const dist = coreRadius * (0.1 + shell * 0.92);
      const px = targetX + Math.cos(angle) * dist;
      const py = targetY + Math.sin(angle) * dist * 0.82 - Math.sin(blastProgress * Math.PI) * gridSize * 0.08 * seededRandom(seed + 7.7);
      const puffRadius = gridSize * (0.08 + seededRandom(seed + 9.4) * 0.32) * wobble * (0.65 + heat * 0.75);
      const alpha = fade * (0.18 + Math.abs(Math.cos(seed)) * 0.34) * (1 - shell * 0.18);

      if (i % 3 === 0) {
        drawGlowParticle(ctx, px, py, puffRadius * 2.3, i % 6 === 0 ? coreColor : secondaryColor, alpha, coreColor);
      } else {
        ctx.fillStyle = rgba(i % 2 === 0 ? secondaryColor : color, alpha * 0.82);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.8, puffRadius * 0.42), 0, Math.PI * 2);
        ctx.fill();
      }
      if (i % 11 === 0) {
        drawSpark(ctx, px, py, angle, gridSize * (0.18 + seededRandom(seed + 11.8) * 0.42), secondaryColor, alpha * 0.56, gridSize * 0.012);
      }
    }

    const core = ctx.createRadialGradient(targetX, targetY, 0, targetX, targetY, coreRadius);
    core.addColorStop(0, rgba(coreColor, fade * 0.32));
    core.addColorStop(0.2, rgba(secondaryColor, fade * 0.26));
    core.addColorStop(0.58, rgba(color, fade * 0.18));
    core.addColorStop(0.83, 'rgba(180, 18, 0, 0.08)');
    core.addColorStop(1, 'rgba(80, 10, 0, 0)');
    ctx.fillStyle = core;
    ctx.shadowColor = color;
    ctx.shadowBlur = 32 * fade;
    ctx.beginPath();
    ctx.arc(targetX, targetY, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    // Shock rings and heat-haze circles.
    for (let i = 0; i < 3; i++) {
      const ringProgress = clamp01((blastProgress - i * 0.08) / 0.62);
      if (ringProgress <= 0 || ringProgress >= 1) continue;

      ctx.beginPath();
      ctx.arc(targetX, targetY, radius * (0.28 + ringProgress * 0.95), 0, Math.PI * 2);
      ctx.strokeStyle = i === 0
        ? rgba(coreColor, (1 - ringProgress) * 0.72)
        : rgba(secondaryColor, (1 - ringProgress) * 0.38);
      ctx.lineWidth = gridSize * (0.12 - i * 0.025) * (1 - ringProgress);
      ctx.stroke();
    }

    // Hot radial tongues broken into spark fragments.
    for (let i = 0; i < 28; i++) {
      const seed = i * 6.173;
      const angle = (i / 28) * Math.PI * 2 + Math.sin(seed) * 0.15;
      const spikeProgress = clamp01((blastProgress - 0.08) / 0.54);
      const inner = radius * (0.18 + Math.abs(Math.sin(seed)) * 0.16);
      const outer = radius * (0.36 + spikeProgress * (0.42 + Math.abs(Math.cos(seed)) * 0.22));
      const segments = 2;

      for (let segment = 0; segment < segments; segment++) {
        const t = (segment + seededRandom(seed + segment * 2.4) * 0.65) / segments;
        const px = targetX + Math.cos(angle + Math.sin(blastProgress * 7 + seed) * 0.07) * (inner + (outer - inner) * t);
        const py = targetY + Math.sin(angle) * (inner + (outer - inner) * t) * 0.9;
        const alpha = fade * (0.12 + spikeProgress * 0.22) * (1 - t * 0.28);
        drawSpark(ctx, px, py, angle + (seededRandom(seed + segment * 4.1) - 0.5) * 0.55, gridSize * (0.12 + seededRandom(seed + segment * 5.2) * 0.28), secondaryColor, alpha, gridSize * 0.012);
        if (segment === 0) {
          drawGlowParticle(ctx, px, py, gridSize * (0.025 + seededRandom(seed + segment * 6.7) * 0.04), color, alpha * 0.75, coreColor);
        }
      }
    }

    // Embers and smoke, strongest after the blast front.
    for (let i = 0; i < 58; i++) {
      const seed = i * 17.17;
      const angle = seededRandom(seed + 1.4) * Math.PI * 2 + Math.sin(seed) * 0.5;
      const emberProgress = clamp01((blastProgress - 0.1) / 0.82);
      const dist = radius * emberProgress * (0.35 + Math.abs(Math.sin(seed)) * 0.75);
      const drift = Math.sin(seed + blastProgress * 9) * gridSize * 0.08;
      const px = targetX + Math.cos(angle) * dist + drift;
      const py = targetY + Math.sin(angle) * dist - emberProgress * gridSize * (0.45 + Math.abs(Math.cos(seed)) * 0.55);
      const alpha = fade * (0.18 + Math.abs(Math.sin(seed * 3)) * 0.42);

      if (i % 4 === 0) {
        ctx.fillStyle = `rgba(80, 65, 55, ${alpha * 0.22})`;
        ctx.beginPath();
        ctx.arc(px, py, gridSize * (0.08 + seededRandom(seed + 22.4) * 0.12), 0, Math.PI * 2);
        ctx.fill();
      } else if (i % 3 === 0) {
        drawGlowParticle(ctx, px, py, gridSize * (0.024 + seededRandom(seed + 22.4) * 0.046), i % 2 === 0 ? coreColor : secondaryColor, alpha * 0.72, coreColor);
      } else {
        ctx.fillStyle = rgba(i % 2 === 0 ? secondaryColor : coreColor, alpha * 0.78);
        ctx.beginPath();
        ctx.arc(px, py, gridSize * (0.025 + seededRandom(seed + 24.8) * 0.04), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawParticleBurst(ctx, {
      x: targetX,
      y: targetY,
      progress: clamp01((blastProgress - 0.04) / 0.8),
      count: 28,
      radius: radius * 1.04,
      color,
      secondaryColor,
      seed: 260,
      size: gridSize * 0.04,
      stretch: 0.82,
      alpha: fade * 0.55
    });

    // Late smoke crown.
    if (blastProgress > 0.38) {
      const smokeProgress = clamp01((blastProgress - 0.38) / 0.62);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 6; i++) {
        const seed = i * 9.91;
        const angle = (i / 12) * Math.PI * 2 + smokeProgress * 0.45;
        const dist = radius * (0.25 + smokeProgress * 0.42 + Math.abs(Math.sin(seed)) * 0.18);
        const px = targetX + Math.cos(angle) * dist;
        const py = targetY + Math.sin(angle) * dist * 0.7 - smokeProgress * gridSize * 0.45;
        const smokeRadius = radius * (0.12 + smokeProgress * 0.16);
        const alpha = smokeProgress * (1 - blastProgress) * 0.22;

        const smoke = ctx.createRadialGradient(px, py, 0, px, py, smokeRadius);
        smoke.addColorStop(0, `rgba(60, 45, 35, ${alpha})`);
        smoke.addColorStop(1, 'rgba(60, 45, 35, 0)');
        ctx.fillStyle = smoke;
        ctx.beginPath();
        ctx.arc(px, py, smokeRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Brief warm wash over the affected radius.
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = `rgba(255, 180, 40, ${0.18 * heat * fade})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([gridSize * 0.2, gridSize * 0.12]);
    ctx.beginPath();
    ctx.arc(targetX, targetY, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
};

export const renderDebris = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    const totalDuration = params.explosionDuration + params.lingerDuration + params.fadeDuration;
    const currentTime = progress * totalDuration;

    let opacity = 1;
    let particleProgress = 0;

    if (currentTime < params.explosionDuration) {
      particleProgress = currentTime / params.explosionDuration;
      opacity = 1;
    } else if (currentTime < params.explosionDuration + params.lingerDuration) {
      particleProgress = 1;
      opacity = 1;
    } else {
      particleProgress = 1;
      const fadeProgress = (currentTime - params.explosionDuration - params.lingerDuration) / params.fadeDuration;
      opacity = 1 - fadeProgress;
    }

    ctx.save();

    // Draw dirt and rubble particles
    for (let i = 0; i < params.particleCount; i++) {
      const angle = (i / params.particleCount) * Math.PI * 2;
      const seed = Math.sin(i * 123.456);
      const speed = 15 + Math.abs(seed) * 25;
      const distance = speed * particleProgress;
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;

      // Different sizes for variety (dirt chunks and small rubble)
      const size = 3 + Math.abs(Math.sin(i * 234.567)) * 5;

      // Brownish-grey colors for dirt and rubble
      const brownness = Math.abs(Math.sin(i * 345.678));
      const r = Math.floor(100 + brownness * 60);
      const g = Math.floor(80 + brownness * 40);
      const b = Math.floor(60 + brownness * 20);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${opacity * (0.6 + Math.abs(Math.sin(i * 456.789)) * 0.4)})`;

      // Draw irregular shapes for more realistic debris
      ctx.beginPath();
      const shapeType = Math.floor(Math.abs(Math.sin(i * 567.890)) * 3);
      if (shapeType === 0) {
        // Square chunks
        ctx.rect(px - size/2, py - size/2, size, size);
      } else if (shapeType === 1) {
        // Triangular chunks
        ctx.moveTo(px, py - size);
        ctx.lineTo(px + size, py + size);
        ctx.lineTo(px - size, py + size);
        ctx.closePath();
      } else {
        // Circular chunks
        ctx.arc(px, py, size * (1 - particleProgress * 0.2), 0, Math.PI * 2);
      }
      ctx.fill();
    }

    ctx.restore();
};
