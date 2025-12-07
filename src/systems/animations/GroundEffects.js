export const renderGroundEffect = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const cx = params.x * gridSize + offsetX;
    const cy = params.y * gridSize + offsetY;
    // Assuming x,y is center, but usually grid coords are top-left.
    // Let's treat x,y as center for area effects usually passed from GameBoard

    const alpha = progress < 0.2 ? progress/0.2 : (progress > 0.8 ? (1-progress)/0.2 : 1);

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
        const seed = i * 100 + progress * 1000;
        const px = (cx - w/2) + (Math.sin(seed) * 0.5 + 0.5) * w;
        const py = (cy - h/2) + (Math.cos(seed * 0.5) * 0.5 + 0.5) * h;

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
    ctx.globalAlpha = progress < 0.2 ? progress / 0.2 : (1 - progress * 0.1); // Fade in then stay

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

    // Bubbles
    if (Math.random() > 0.5) {
         const bx = (Math.random() - 0.5) * width * 0.8;
         const by = (Math.random() - 0.5) * height * 0.8;
         ctx.beginPath();
         ctx.arc(bx, by, 3, 0, Math.PI*2);
         ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
         ctx.fill();
    }

    ctx.restore();
};

export const renderAcidSplatter = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const size = gridSize * 0.8;
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Main splat
    const splatSize = size * (0.5 + progress * 0.5);
    ctx.fillStyle = params.color || '#00ff00';

    // Draw amorphous shape
    ctx.beginPath();
    ctx.arc(x, y, splatSize * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Satellite droplets
    const droplets = 8;
    for (let i = 0; i < droplets; i++) {
        const angle = (i / droplets) * Math.PI * 2 + progress * 2;
        const dist = splatSize * 0.6 + (Math.sin(i * 10) * 10);
        const dropletSize = size * 0.1 * (1 - progress);

        const dx = x + Math.cos(angle) * dist;
        const dy = y + Math.sin(angle) * dist;

        ctx.beginPath();
        ctx.arc(dx, dy, dropletSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // Bubbles
    if (progress < 0.8) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        const bubbleCount = 3;
        for (let i = 0; i < bubbleCount; i++) {
            const bx = x + Math.sin(i * 5 + progress * 10) * size * 0.3;
            const by = y + Math.cos(i * 5 + progress * 10) * size * 0.3;
            ctx.beginPath();
            ctx.arc(bx, by, size * 0.05 * (1 - progress), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

export const renderIceFall = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    // Falling shards
    const shards = 6;
    ctx.save();

    for (let i = 0; i < shards; i++) {
        const seed = i * 1337;
        const delay = (seed % 100) / 200; // 0 to 0.5
        const localProgress = (progress - delay) / 0.5;

        if (localProgress >= 0 && localProgress <= 1) {
            // Fall from above
            const startY = y - gridSize * 2;
            const endY = y + (Math.sin(seed) * gridSize * 0.5);
            const currentY = startY + (endY - startY) * localProgress;

            const spread = gridSize * 0.8;
            const currentX = x + Math.cos(seed) * spread;

            ctx.globalAlpha = 1 - localProgress;
            ctx.fillStyle = params.color || '#aaddff';
            ctx.shadowColor = 'white';
            ctx.shadowBlur = 5;

            // Draw icicle shape
            ctx.beginPath();
            ctx.moveTo(currentX, currentY); // Top center
            ctx.lineTo(currentX - 5, currentY - 20); // Top left
            ctx.lineTo(currentX + 5, currentY - 20); // Top right
            ctx.fill();

            // Impact
            if (localProgress > 0.9) {
                ctx.beginPath();
                ctx.arc(currentX, endY, 10 * (localProgress - 0.9) * 10, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.fill();
            }
        }
    }

    ctx.restore();
};
