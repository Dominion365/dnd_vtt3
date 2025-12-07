export const renderDivinePillar = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;

    // Fade in then out
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Pillar
    const gradient = ctx.createLinearGradient(x - 20, y, x + 20, y);
    const color = params.color || '#ffd700'; // Gold
    gradient.addColorStop(0, `rgba(255, 255, 255, 0)`);
    gradient.addColorStop(0.2, color); // We rely on globalAlpha for fade
    gradient.addColorStop(0.5, `rgba(255, 255, 255, 1)`);
    gradient.addColorStop(0.8, color);
    gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

    // Draw massive vertical beam
    const height = 1000; // Screen height approx
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 30, y - height/2, 60, height);

    // Ground glowing ring
    ctx.beginPath();
    ctx.ellipse(x, y, 40 * progress, 15 * progress, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 200, 1)`;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Particles rising
    const particleCount = 10;
    for (let i = 0; i < particleCount; i++) {
        const pY = y + (Math.sin(i * 10 + progress * 20) * 100) - 50;
        const pX = x + (Math.cos(i * 20) * 20);

        ctx.beginPath();
        ctx.arc(pX, pY, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 200, 1)`;
        ctx.fill();
    }

    ctx.restore();
};

export const renderRestorativeGlow = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.8;

    // Smooth pulse: fade in -> sustain -> fade out
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.7 ? (1 - progress) / 0.3 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Main Glow
    const grad = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.8)'); // White core
    grad.addColorStop(0.4, (params.color || '#00ff00').replace('rgb', 'rgba').replace(')', ', 0.5)')); // Green/Color mid
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI*2);
    ctx.fill();

    // Glitter Particles
    const particleCount = 15;
    const time = Date.now() / 100; // Use real time for shimmer or just progress

    for (let i = 0; i < particleCount; i++) {
        const pProgress = (progress * 2 + i * 0.1) % 1;
        // Spiral rising
        const angle = (i * (Math.PI * 2 / 5)) + progress * Math.PI;
        const dist = radius * (0.5 + Math.sin(pProgress * Math.PI) * 0.5);
        const pX = x + Math.cos(angle) * dist;
        const pY = y + Math.sin(angle) * dist - (pProgress * gridSize * 0.5); // Float up slightly

        const size = (Math.sin(pProgress * Math.PI) + 0.5) * 2;

        ctx.fillStyle = params.secondaryColor || '#ffffff';
        ctx.beginPath();
        ctx.arc(pX, pY, size, 0, Math.PI*2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderSpectralHand = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    // Projectile or stationary?
    // If toX exists, it flies. Else it stays at x,y.
    let x, y;

    if (params.toX !== undefined) {
        // Flying
        const startX = params.fromX * gridSize + offsetX;
        const startY = params.fromY * gridSize + offsetY;
        const endX = params.toX * gridSize + offsetX;
        const endY = params.toY * gridSize + offsetY;
        x = startX + (endX - startX) * progress;
        y = startY + (endY - startY) * progress;
    } else {
        x = params.x * gridSize + offsetX;
        y = params.y * gridSize + offsetY;
    }

    const opacity = progress < 0.1 ? progress / 0.1 : (progress > 0.9 ? (1 - progress) / 0.1 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);

    if (params.toX !== undefined) {
        const angle = Math.atan2((params.toY * gridSize) - (params.fromY * gridSize), (params.toX * gridSize) - (params.fromX * gridSize));
        ctx.rotate(angle + Math.PI/2); // Point forward
    }

    // Draw skeletal hand shape
    ctx.shadowColor = params.color || '#00ffff'; // Cyan default
    ctx.shadowBlur = 10;
    ctx.strokeStyle = params.secondaryColor || '#ffffff';
    ctx.lineWidth = 2;
    ctx.fillStyle = `rgba(200, 200, 255, 0.2)`;

    // Palm
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(10, 10);
    ctx.lineTo(8, -10);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fingers
    const fingers = [-6, -2, 2, 6];
    const lengths = [12, 16, 15, 11];

    fingers.forEach((fx, i) => {
        ctx.beginPath();
        ctx.moveTo(fx, -10);
        // Curl animation if gripping
        const curl = Math.sin(progress * 10) * 5;
        ctx.quadraticCurveTo(fx, -10 - lengths[i]/2, fx + curl, -10 - lengths[i]);
        ctx.stroke();
    });

    ctx.restore();
};

export const renderDarkTendrils = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 1) * gridSize;

    ctx.save();

    const tendrils = 8;
    ctx.strokeStyle = params.color || '#4b0082'; // Indigo
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    for(let i=0; i<tendrils; i++) {
        const angle = (i / tendrils) * Math.PI * 2;

        // Wiggle
        const wiggle = Math.sin(progress * 10 + i) * 0.2;
        const len = radius * Math.min(1, progress * 3); // Grow fast

        // Start point
        const sx = x + Math.cos(angle) * (gridSize * 0.2);
        const sy = y + Math.sin(angle) * (gridSize * 0.2);

        // End point
        const ex = x + Math.cos(angle + wiggle) * len;
        const ey = y + Math.sin(angle + wiggle) * len;

        // Control point for curve
        const cx = x + Math.cos(angle + wiggle * 2) * (len * 0.5);
        const cy = y + Math.sin(angle + wiggle * 2) * (len * 0.5);

        ctx.globalAlpha = 1 - progress; // Fade out
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
    }

    // Central darkness pool
    ctx.fillStyle = params.secondaryColor || '#000000';
    ctx.globalAlpha = (progress < 0.2 ? progress / 0.2 : (1 - progress)) * 0.7;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.8, radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderSanctuaryShield = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.6;

    const opacity = progress < 0.1 ? progress / 0.1 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Shield shimmer
    ctx.strokeStyle = params.color || '#ffd700'; // Gold
    ctx.lineWidth = 2;
    ctx.shadowColor = params.secondaryColor || '#ffffff';
    ctx.shadowBlur = 5;

    // Draw hexagon or circle shield
    ctx.beginPath();
    // Rotate
    const rot = progress * Math.PI;
    const sides = 6;
    for (let i = 0; i <= sides; i++) {
        const angle = rot + (i / sides) * Math.PI * 2;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (i===0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner fill
    ctx.globalAlpha = opacity * 0.1; // Reduce alpha for fill
    ctx.fillStyle = params.color || '#ffd700';
    ctx.fill();

    ctx.restore();
};

export const renderMoonbeam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1;

    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Vertical beam
    const gradient = ctx.createLinearGradient(x - radius, y, x + radius, y);
    const color = params.color || '#e0e0ff'; // Pale blue/silver
    gradient.addColorStop(0, `rgba(255, 255, 255, 0)`);
    gradient.addColorStop(0.2, color);
    gradient.addColorStop(0.5, `rgba(255, 255, 255, 1)`);
    gradient.addColorStop(0.8, color);
    gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - 1000, radius * 2, 1000);

    // Ground pool
    const rGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    rGradient.addColorStop(0, '#ffffff');
    rGradient.addColorStop(0.5, color);
    rGradient.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = rGradient;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.4, 0, 0, Math.PI*2);
    ctx.fill();

    // Floating motes
    const motes = 8;
    for (let i = 0; i < motes; i++) {
        const h = Math.random() * 200;
        const w = (Math.random() - 0.5) * radius * 1.5;
        const speed = (progress * 100) + (i * 20);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(x + w, y - ((h + speed) % 200), 2, 0, Math.PI*2);
        ctx.fill();
    }

    ctx.restore();
};

export const renderSacredFlame = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Descending flame column
    const flameHeight = gridSize * 4;
    const currentHeight = flameHeight * Math.min(1, progress * 2);
    const startY = y - gridSize * 4;

    const grad = ctx.createLinearGradient(x, startY, x, y);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(0.5, params.color || '#ffd700'); // Gold
    grad.addColorStop(1, '#ffffff');

    ctx.fillStyle = grad;

    // Draw flame shape
    ctx.beginPath();
    ctx.moveTo(x - 10, startY);
    ctx.quadraticCurveTo(x - 20, (startY + y)/2, x - 10, y);
    ctx.lineTo(x + 10, y);
    ctx.quadraticCurveTo(x + 20, (startY + y)/2, x + 10, startY);
    ctx.fill();

    // Impact ring
    if (progress > 0.4) {
        ctx.beginPath();
        ctx.ellipse(x, y, gridSize * 0.5 * (progress - 0.4), gridSize * 0.2 * (progress - 0.4), 0, 0, Math.PI*2);
        ctx.strokeStyle = params.secondaryColor || '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.restore();
};

export const renderHealingPulse = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const maxRadius = gridSize * 1.5;
    const currentRadius = maxRadius * progress;
    const opacity = 1 - progress;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Expanding ring
    ctx.strokeStyle = params.color || '#00ff00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, currentRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Floating '+' signs
    const count = 6;
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + progress;
        const dist = currentRadius * 0.7;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;

        ctx.fillStyle = params.secondaryColor || '#ffffff';
        const size = 6;

        ctx.save();
        ctx.translate(px, py);
        ctx.fillRect(-size/2, -size/6, size, size/3);
        ctx.fillRect(-size/6, -size/2, size/3, size);
        ctx.restore();
    }

    ctx.restore();
};

export const renderSpiritualWeapon = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);

    // Swing animation
    const swingAngle = Math.sin(progress * Math.PI * 2) * 0.5;
    ctx.rotate(swingAngle);

    // Draw Spectral Hammer
    ctx.fillStyle = `rgba(200, 200, 255, 0.6)`;
    ctx.shadowColor = params.color || '#add8e6';
    ctx.shadowBlur = 10;

    // Handle
    ctx.fillRect(-5, -30, 10, 60);
    // Head
    ctx.fillRect(-20, -40, 40, 20);

    // Outline
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-5, -30, 10, 60);
    ctx.strokeRect(-20, -40, 40, 20);

    ctx.restore();
};
