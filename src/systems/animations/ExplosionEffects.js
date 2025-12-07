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
