export const renderMagicMissile = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    // If params.count is defined, we render a swarm of missiles towards the target
    // Otherwise fallback to single missile
    const count = params.count || 1;
    const targets = params.targets || [{ x: params.toX, y: params.toY }]; // Support multiple targets in one anim call?
    // Actually, usually AnimationManager calls this ONCE per missile or uses playMagicMissile helper.
    // Let's make "renderMagicMissile" handle a SINGLE missile, but make it fancier.
    // AND create a new "renderMagicMissileSwarm" if we want to show many at once.

    // BUT, the user asked for "different amounts ... based on casting level".
    // The previous implementation of `playMagicMissile` in AnimationManager spawned individual animations.
    // To make it look like a swarm, we should improve the TRAIL and maybe have multiple "heads" if it's a high level?
    // Or just trust the AnimationManager to spawn N of them.
    // LET'S UPGRADE VISUALS:

    const startX = params.fromX * gridSize + offsetX;
    const startY = params.fromY * gridSize + offsetY;
    const endX = params.toX * gridSize + offsetX;
    const endY = params.toY * gridSize + offsetY;

    // Complex path: Bézier curve with wobbles
    // Control point varies by progress to create "seeking" wiggle
    const dx = endX - startX;
    const dy = endY - startY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);

    // Unique wobble per missile (using startX as seed)
    const seed = startX * 13 + startY * 7;
    const wobbleFreq = 6;
    const wobbleAmp = 30 * (1 - progress); // Reduces as hits target
    const wobble = Math.sin(progress * Math.PI * wobbleFreq + seed) * wobbleAmp;

    // Arc offset (so they don't all travel straight line)
    const arcHeight = (params.controlPointOffset || 0) * 50;
    const arcX = startX + dx * 0.5 + Math.cos(angle + Math.PI / 2) * (wobble + arcHeight);
    const arcY = startY + dy * 0.5 + Math.sin(angle + Math.PI / 2) * (wobble + arcHeight);

    // Quadratic Bezier interpolation calculation
    // P = (1-t)^2 * P0 + 2(1-t)t * P1 + t^2 * P2
    const t = progress;
    const invT = 1 - t;

    const currentX = (invT * invT * startX) + (2 * invT * t * arcX) + (t * t * endX);
    const currentY = (invT * invT * startY) + (2 * invT * t * arcY) + (t * t * endY);

    ctx.save();

    // Energy Core
    const color = params.color || '#8a2be2'; // Violet
    const trailColor = params.trailColor || '#dda0dd'; // Plum

    ctx.shadowBlur = 15;
    ctx.shadowColor = color;
    ctx.fillStyle = '#ffffff'; // White hot center

    ctx.beginPath();
    ctx.arc(currentX, currentY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(currentX, currentY, 6, 0, Math.PI * 2); // Color halo
    ctx.fill();

    // Trail / Tail (draw previous positions slightly reduced)
    const tailLength = 10;
    ctx.lineCap = 'round';

    for (let i = 1; i <= tailLength; i++) {
        const lagT = Math.max(0, t - (i * 0.05));
        const lagInvT = 1 - lagT;

        // Re-calculate pos at lagT
        const wAmp = 30 * (1 - lagT);
        const w = Math.sin(lagT * Math.PI * wobbleFreq + seed) * wAmp;
        const ax = startX + dx * 0.5 + Math.cos(angle + Math.PI / 2) * (w + arcHeight);
        const ay = startY + dy * 0.5 + Math.sin(angle + Math.PI / 2) * (w + arcHeight);

        const px = (lagInvT * lagInvT * startX) + (2 * lagInvT * lagT * ax) + (lagT * lagT * endX);
        const py = (lagInvT * lagInvT * startY) + (2 * lagInvT * lagT * ay) + (lagT * lagT * endY);

        ctx.beginPath();
        ctx.arc(px, py, 5 - (i * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = trailColor;
        ctx.globalAlpha = (1 - i / tailLength) * 0.6;
        ctx.fill();
    }

    ctx.restore();
};
