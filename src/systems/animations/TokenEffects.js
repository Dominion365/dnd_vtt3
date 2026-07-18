import { ANIMATION_TYPES } from '../AnimationManager';

export const renderHitImpact = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = params.size * (1 - progress * 0.5);
    const opacity = 1 - progress;

    ctx.save();

    for (let i = 0; i < 3; i++) {
      const ringProgress = Math.max(0, progress - i * 0.2);
      const ringSize = size * (1 + ringProgress);
      const ringOpacity = opacity * (1 - ringProgress);

      ctx.strokeStyle = `rgba(255, 255, 255, ${ringOpacity})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, ringSize, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sparks
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const distance = size * progress * 2;
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;

      ctx.fillStyle = `rgba(255, 200, 100, ${opacity})`;
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
};

export const renderTokenShake = (ctx, params, progress, activeAnimations) => {
    // This effect is handled by GameBoard when rendering tokens
    // We just store the shake data for retrieval, effectively "rendering" the shake state
    params.shakeX = Math.sin(progress * Math.PI * 8) * params.intensity * (1 - progress);
    params.shakeY = Math.cos(progress * Math.PI * 8) * params.intensity * (1 - progress);
};

// Helper to retrieve shake state
export const getTokenShake = (x, y, activeAnimations) => {
    const shakeAnim = activeAnimations.find(anim =>
      anim.type === ANIMATION_TYPES.TOKEN_SHAKE &&
      anim.params.x === x &&
      anim.params.y === y
    );
    return shakeAnim ? { x: shakeAnim.params.shakeX || 0, y: shakeAnim.params.shakeY || 0 } : { x: 0, y: 0 };
};

export const renderTokenFlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const opacity = Math.sin(progress * Math.PI * 3) * (1 - progress);

    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${opacity * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, gridSize * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

export const renderBloodSplatter = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;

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

    for (let i = 0; i < params.particleCount; i++) {
      const angle = (i / params.particleCount) * Math.PI * 2;
      const seed = Math.sin(i * 123.456);
      const speed = 20 + seed * 20;
      const distance = speed * particleProgress;
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;
      const size = 2 + Math.abs(Math.sin(i * 234.567)) * 3;

      ctx.fillStyle = `rgba(180, 0, 0, ${opacity * (0.7 + Math.abs(Math.sin(i * 345.678)) * 0.3)})`;
      ctx.beginPath();
      ctx.arc(px, py, size * (1 - particleProgress * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
};

export const renderTokenPushback = (ctx, params, progress) => {
    const pushProgress = progress < 0.5 ? progress * 2 : 2 - progress * 2;
    const easing = Math.sin(pushProgress * Math.PI / 2);
    params.pushX = Math.cos(params.angle) * params.distance * easing;
    params.pushY = Math.sin(params.angle) * params.distance * easing;
};

export const getTokenPushback = (x, y, activeAnimations) => {
    const pushAnim = activeAnimations.find(anim =>
      anim.type === ANIMATION_TYPES.TOKEN_PUSHBACK &&
      anim.params.x === x &&
      anim.params.y === y
    );
    return pushAnim ? { x: pushAnim.params.pushX || 0, y: pushAnim.params.pushY || 0 } : { x: 0, y: 0 };
};
