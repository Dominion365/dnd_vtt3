import { LOW_LEVEL_SPELL_ANIMATIONS } from '../../data/lowLevelSpellAnimations.js';
import { MID_LEVEL_SPELL_ANIMATIONS } from '../../data/midLevelSpellAnimations.js';
import { clamp01, colorWithAlpha, drawGlowParticle, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

const TAU = Math.PI * 2;
const toPixel = (value, gridSize, offset) => value * gridSize + offset;

const stringSeed = (value = 'spell') => {
    let seed = 23;
    for (let i = 0; i < value.length; i++) seed = (seed * 33 + value.charCodeAt(i)) % 100003;
    return seed;
};

const effectAlpha = (params, progress) => {
    if (params.persistent) return 1;
    if (progress < 0.12) return progress / 0.12;
    if (progress > 0.8) return Math.max(0, (1 - progress) / 0.2);
    return 1;
};

const drawSoftField = (ctx, x, y, radius, color, secondaryColor, alpha, dark = false) => {
    const gradient = ctx.createRadialGradient(x, y, radius * 0.04, x, y, radius);
    gradient.addColorStop(0, colorWithAlpha(dark ? '#020617' : secondaryColor, alpha * (dark ? 0.48 : 0.18)));
    gradient.addColorStop(0.55, colorWithAlpha(color, alpha * 0.13));
    gradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
};

const drawSegmentedRing = (ctx, x, y, radius, rotation, color, alpha, segments, width) => {
    ctx.strokeStyle = colorWithAlpha(color, alpha);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (let i = 0; i < segments; i++) {
        const start = rotation + i / segments * TAU;
        ctx.beginPath();
        ctx.arc(x, y, radius, start, start + TAU / segments * 0.55);
        ctx.stroke();
    }
};

const drawRectField = (ctx, x, y, width, height, color, secondaryColor, alpha, progress) => {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = colorWithAlpha(color, alpha * 0.1);
    ctx.fillRect(x - width / 2, y - height / 2, width, height);
    ctx.restore();
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.42);
    ctx.lineWidth = Math.max(1, Math.min(width, height) * 0.006);
    ctx.setLineDash([Math.max(6, width * 0.025), Math.max(5, width * 0.018)]);
    ctx.lineDashOffset = -progress * Math.max(11, width * 0.043);
    ctx.strokeRect(x - width / 2, y - height / 2, width, height);
    ctx.setLineDash([]);
};

const polygon = (ctx, sides, radius, rotation = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const angle = rotation + i / sides * TAU;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
};

const drawSymbol = (ctx, symbol, x, y, size, rotation, color, secondaryColor, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.84);
    ctx.fillStyle = colorWithAlpha(color, alpha * 0.34);
    ctx.lineWidth = Math.max(1, size * 0.11);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (symbol) {
        case 'shield':
            ctx.beginPath();
            ctx.moveTo(0, -size);
            ctx.lineTo(size * 0.75, -size * 0.58);
            ctx.lineTo(size * 0.58, size * 0.48);
            ctx.lineTo(0, size);
            ctx.lineTo(-size * 0.58, size * 0.48);
            ctx.lineTo(-size * 0.75, -size * 0.58);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
        case 'sprout':
        case 'leaf':
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.quadraticCurveTo(-size * 0.18, 0, 0, -size * 0.92);
            ctx.stroke();
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(0, -size * 0.15);
                ctx.quadraticCurveTo(side * size * 0.85, -size * 0.75, side * size * 0.72, size * 0.05);
                ctx.quadraticCurveTo(side * size * 0.28, size * 0.2, 0, -size * 0.15);
                ctx.fill();
                ctx.stroke();
            }
            break;
        case 'star':
        case 'spark':
        case 'sun':
            for (let ray = 0; ray < 8; ray++) {
                const angle = ray / 8 * TAU;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * size * 0.42, Math.sin(angle) * size * 0.42);
                ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.32, 0, TAU);
            ctx.fill();
            ctx.stroke();
            break;
        case 'stitch':
            ctx.beginPath();
            ctx.moveTo(-size, 0);
            ctx.lineTo(size, 0);
            ctx.stroke();
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(i * size * 0.34 - size * 0.12, -size * 0.36);
                ctx.lineTo(i * size * 0.34 + size * 0.12, size * 0.36);
                ctx.stroke();
            }
            break;
        case 'whisper':
        case 'voice':
        case 'wave':
            for (let arc = 0; arc < 3; arc++) {
                ctx.beginPath();
                ctx.arc(-size * 0.72, 0, size * (0.42 + arc * 0.28), -0.72, 0.72);
                ctx.stroke();
            }
            break;
        case 'cube':
        case 'frame':
            ctx.strokeRect(-size * 0.72, -size * 0.72, size * 1.44, size * 1.44);
            ctx.beginPath();
            ctx.moveTo(-size * 0.72, -size * 0.72);
            ctx.lineTo(-size * 0.28, -size);
            ctx.lineTo(size, -size);
            ctx.lineTo(size, size * 0.3);
            ctx.lineTo(size * 0.72, size * 0.72);
            ctx.stroke();
            break;
        case 'droplet':
            ctx.beginPath();
            ctx.moveTo(0, -size);
            ctx.bezierCurveTo(size * 0.85, -size * 0.08, size * 0.64, size, 0, size);
            ctx.bezierCurveTo(-size * 0.64, size, -size * 0.85, -size * 0.08, 0, -size);
            ctx.fill();
            ctx.stroke();
            break;
        case 'flame':
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.bezierCurveTo(-size, size * 0.46, -size * 0.55, -size * 0.2, -size * 0.12, -size);
            ctx.bezierCurveTo(size * 0.18, -size * 0.5, size, size * 0.16, 0, size);
            ctx.fill();
            ctx.stroke();
            break;
        case 'cloud':
            ctx.beginPath();
            ctx.arc(-size * 0.48, size * 0.12, size * 0.42, 0, TAU);
            ctx.arc(0, -size * 0.18, size * 0.58, 0, TAU);
            ctx.arc(size * 0.52, size * 0.12, size * 0.4, 0, TAU);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-size * 0.82, size * 0.36);
            ctx.lineTo(size * 0.84, size * 0.36);
            ctx.stroke();
            break;
        case 'staff':
        case 'sword':
        case 'hammer':
        case 'arrow': {
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.lineTo(0, -size * 0.72);
            ctx.stroke();
            if (symbol === 'hammer') {
                ctx.strokeRect(-size * 0.52, -size, size * 1.04, size * 0.32);
            } else if (symbol === 'arrow') {
                ctx.beginPath();
                ctx.moveTo(0, -size);
                ctx.lineTo(-size * 0.35, -size * 0.52);
                ctx.lineTo(size * 0.35, -size * 0.52);
                ctx.closePath();
                ctx.fill();
            } else if (symbol === 'sword') {
                ctx.beginPath();
                ctx.moveTo(-size * 0.38, size * 0.45);
                ctx.lineTo(size * 0.38, size * 0.45);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, -size);
                ctx.lineTo(-size * 0.16, -size * 0.62);
                ctx.lineTo(size * 0.16, -size * 0.62);
                ctx.closePath();
                ctx.fill();
            }
            break;
        }
        case 'pulse':
        case 'heart':
            ctx.beginPath();
            ctx.moveTo(0, size * 0.8);
            ctx.bezierCurveTo(-size * 1.05, size * 0.15, -size * 0.72, -size * 0.72, 0, -size * 0.25);
            ctx.bezierCurveTo(size * 0.72, -size * 0.72, size * 1.05, size * 0.15, 0, size * 0.8);
            ctx.fill();
            ctx.stroke();
            break;
        case 'diamond':
        case 'warning':
            polygon(ctx, symbol === 'warning' ? 3 : 4, size);
            ctx.fill();
            ctx.stroke();
            break;
        case 'reticle':
        case 'eye':
        case 'closed-eye':
            ctx.beginPath();
            ctx.ellipse(0, 0, size, size * 0.5, 0, 0, TAU);
            ctx.stroke();
            if (symbol === 'closed-eye') {
                ctx.beginPath();
                ctx.moveTo(-size, -size * 0.72);
                ctx.lineTo(size, size * 0.72);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, size * 0.24, 0, TAU);
                ctx.fill();
            }
            if (symbol === 'reticle') {
                for (let i = 0; i < 4; i++) {
                    const angle = i / 4 * TAU;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(angle) * size * 0.72, Math.sin(angle) * size * 0.72);
                    ctx.lineTo(Math.cos(angle) * size * 1.25, Math.sin(angle) * size * 1.25);
                    ctx.stroke();
                }
            }
            break;
        case 'paw':
        case 'hoof':
            ctx.beginPath();
            ctx.ellipse(0, size * 0.3, size * 0.52, size * 0.46, 0, 0, TAU);
            ctx.fill();
            ctx.stroke();
            for (let toe = -1; toe <= 1; toe++) {
                ctx.beginPath();
                ctx.arc(toe * size * 0.48, -size * (0.35 + Math.abs(toe) * 0.05), size * 0.2, 0, TAU);
                ctx.fill();
                ctx.stroke();
            }
            break;
        case 'runes':
        case 'script':
            for (let line = -1; line <= 1; line++) {
                ctx.beginPath();
                ctx.moveTo(-size, line * size * 0.42);
                ctx.quadraticCurveTo(0, line * size * 0.42 + (line % 2 ? size * 0.22 : -size * 0.22), size, line * size * 0.42);
                ctx.stroke();
            }
            break;
        case 'mask':
            ctx.beginPath();
            ctx.moveTo(-size, -size * 0.65);
            ctx.quadraticCurveTo(0, -size, size, -size * 0.65);
            ctx.lineTo(size * 0.72, size * 0.55);
            ctx.quadraticCurveTo(0, size, -size * 0.72, size * 0.55);
            ctx.closePath();
            ctx.stroke();
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(side * size * 0.38, -size * 0.15, size * 0.22, size * 0.12, 0, 0, TAU);
                ctx.stroke();
            }
            break;
        case 'vine':
            ctx.beginPath();
            ctx.moveTo(-size, size * 0.65);
            ctx.bezierCurveTo(-size * 0.35, -size, size * 0.35, size, size, -size * 0.65);
            ctx.stroke();
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(side * size * 0.2, 0);
                ctx.lineTo(side * size * 0.62, -size * 0.35);
                ctx.stroke();
            }
            break;
        case 'boot':
            ctx.beginPath();
            ctx.moveTo(-size * 0.42, -size);
            ctx.lineTo(size * 0.25, -size);
            ctx.lineTo(size * 0.25, size * 0.25);
            ctx.lineTo(size, size * 0.55);
            ctx.lineTo(size * 0.75, size);
            ctx.lineTo(-size * 0.3, size * 0.82);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
        case 'feather':
            ctx.beginPath();
            ctx.moveTo(-size * 0.72, size);
            ctx.quadraticCurveTo(-size * 0.24, -size * 0.9, size * 0.86, -size);
            ctx.quadraticCurveTo(size * 0.62, size * 0.25, -size * 0.72, size);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-size * 0.72, size);
            ctx.lineTo(size * 0.62, -size * 0.72);
            ctx.stroke();
            break;
        case 'berry':
            for (let berry = 0; berry < 3; berry++) {
                const angle = berry / 3 * TAU - Math.PI / 2;
                ctx.beginPath();
                ctx.arc(Math.cos(angle) * size * 0.35, Math.sin(angle) * size * 0.35, size * 0.32, 0, TAU);
                ctx.fill();
                ctx.stroke();
            }
            break;
        case 'disk':
            ctx.beginPath();
            ctx.ellipse(0, 0, size, size * 0.38, 0, 0, TAU);
            ctx.fill();
            ctx.stroke();
            break;
        case 'hand':
            ctx.strokeRect(-size * 0.42, -size * 0.05, size * 0.84, size * 0.9);
            for (let finger = -2; finger <= 2; finger++) {
                ctx.beginPath();
                ctx.moveTo(finger * size * 0.2, 0);
                ctx.lineTo(finger * size * 0.2, -size * (0.7 + (2 - Math.abs(finger)) * 0.1));
                ctx.stroke();
            }
            break;
        case 'omen':
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.arc(side * size * 0.32, 0, size * 0.58, side < 0 ? -Math.PI / 2 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI * 1.5);
                ctx.stroke();
            }
            break;
        case 'bark':
            polygon(ctx, 6, size);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-size * 0.25, -size * 0.75);
            ctx.lineTo(size * 0.12, -size * 0.1);
            ctx.lineTo(-size * 0.08, size * 0.72);
            ctx.stroke();
            break;
        case 'crown':
            ctx.beginPath();
            ctx.moveTo(-size, size * 0.65);
            ctx.lineTo(-size * 0.82, -size * 0.65);
            ctx.lineTo(-size * 0.28, -size * 0.12);
            ctx.lineTo(0, -size);
            ctx.lineTo(size * 0.28, -size * 0.12);
            ctx.lineTo(size * 0.82, -size * 0.65);
            ctx.lineTo(size, size * 0.65);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
        case 'mind':
        case 'spiral':
            ctx.beginPath();
            for (let step = 0; step < 28; step++) {
                const t = step / 27;
                const angle = t * TAU * 2.2;
                const radius = size * t;
                const px = Math.cos(angle) * radius;
                const py = Math.sin(angle) * radius;
                if (step === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
            break;
        case 'scale':
            ctx.strokeRect(-size, -size, size * 2, size * 2);
            ctx.strokeRect(-size * 0.52, -size * 0.52, size * 1.04, size * 1.04);
            break;
        case 'snowflake':
            for (let ray = 0; ray < 6; ray++) {
                const angle = ray / 6 * TAU;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
                ctx.stroke();
            }
            break;
        case 'key':
            ctx.beginPath();
            ctx.arc(-size * 0.48, 0, size * 0.42, 0, TAU);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-size * 0.06, 0);
            ctx.lineTo(size, 0);
            ctx.lineTo(size, size * 0.36);
            ctx.moveTo(size * 0.62, 0);
            ctx.lineTo(size * 0.62, size * 0.3);
            ctx.stroke();
            break;
        case 'cross':
            ctx.fillRect(-size * 0.22, -size, size * 0.44, size * 2);
            ctx.fillRect(-size, -size * 0.22, size * 2, size * 0.44);
            ctx.strokeRect(-size * 0.22, -size, size * 0.44, size * 2);
            break;
        case 'lift':
            ctx.beginPath();
            ctx.moveTo(-size * 0.75, size * 0.42);
            ctx.lineTo(0, -size * 0.58);
            ctx.lineTo(size * 0.75, size * 0.42);
            ctx.moveTo(-size * 0.75, size);
            ctx.lineTo(0, 0);
            ctx.lineTo(size * 0.75, size);
            ctx.stroke();
            break;
        case 'mouth':
            ctx.beginPath();
            ctx.moveTo(-size, 0);
            ctx.quadraticCurveTo(0, -size, size, 0);
            ctx.quadraticCurveTo(0, size, -size, 0);
            ctx.fill();
            ctx.stroke();
            break;
        case 'spider':
            ctx.beginPath();
            ctx.ellipse(0, 0, size * 0.42, size * 0.68, 0, 0, TAU);
            ctx.fill();
            for (let leg = 0; leg < 4; leg++) {
                const yOffset = (leg - 1.5) * size * 0.28;
                for (const side of [-1, 1]) {
                    ctx.beginPath();
                    ctx.moveTo(side * size * 0.3, yOffset);
                    ctx.lineTo(side * size * 0.92, yOffset + (leg < 2 ? -1 : 1) * size * 0.26);
                    ctx.stroke();
                }
            }
            break;
        default:
            polygon(ctx, 6, size);
            ctx.fill();
            ctx.stroke();
            break;
    }
    ctx.restore();
};

const drawMotes = (ctx, x, y, radius, progress, seed, count, color, secondaryColor, alpha, direction = 1) => {
    for (let i = 0; i < count; i++) {
        const life = loopLife(progress, seededRandom(seed + i * 5.8), 1 + i % 2);
        const angle = seededRandom(seed + i * 3.4) * TAU + loopPhase(progress, i % 2 ? -direction : direction);
        const distance = radius * (0.34 + seededRandom(seed + i * 8.3) * 0.66);
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        drawGlowParticle(ctx, px, py, radius * 0.055, i % 4 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.55, secondaryColor);
    }
};

const drawCastThread = (ctx, params, progress, gridSize, offsetX, offsetY, color, secondaryColor, alpha) => {
    if (params.fromX == null || params.toX == null || params.placement === 'caster' || params.placement === 'area') return;
    if (params.persistent && !['bond', 'drain'].includes(params.motif)) return;
    const sx = toPixel(params.fromX, gridSize, offsetX);
    const sy = toPixel(params.fromY, gridSize, offsetY);
    const tx = toPixel(params.toX, gridSize, offsetX);
    const ty = toPixel(params.toY, gridSize, offsetY);
    const dx = tx - sx;
    const dy = ty - sy;
    const travel = params.persistent ? 1 : clamp01(progress / 0.62);
    ctx.strokeStyle = colorWithAlpha(color, alpha * 0.22);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + dx * travel, sy + dy * travel);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
        const t = clamp01(travel - i / 15);
        drawGlowParticle(ctx, sx + dx * t, sy + dy * t, gridSize * 0.035, i % 3 ? color : secondaryColor, alpha * (1 - i / 15) * 0.55, secondaryColor);
    }
};

const renderWindLine = (ctx, params, config, progress, gridSize, offsetX, offsetY, alpha) => {
    const sx = toPixel(params.fromX ?? params.x ?? 0, gridSize, offsetX);
    const sy = toPixel(params.fromY ?? params.y ?? 0, gridSize, offsetY);
    const tx = toPixel(params.toX ?? (params.fromX ?? params.x ?? 0) + (params.length || config.length || 12), gridSize, offsetX);
    const ty = toPixel(params.toY ?? params.fromY ?? params.y ?? 0, gridSize, offsetY);
    const dx = tx - sx;
    const dy = ty - sy;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let stream = 0; stream < 7; stream++) {
        const side = (stream - 3) * gridSize * 0.11;
        ctx.strokeStyle = colorWithAlpha(stream % 2 ? config.primary : config.secondary, alpha * (0.22 + stream % 3 * 0.08));
        ctx.lineWidth = gridSize * 0.025;
        ctx.beginPath();
        for (let step = 0; step <= 28; step++) {
            const t = step / 28;
            const wave = Math.sin(t * TAU * 4 + loopPhase(progress, 2) + stream) * gridSize * 0.08;
            const px = sx + dx * t + nx * (side + wave);
            const py = sy + dy * t + ny * (side + wave);
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
    }
    const seed = stringSeed(params.spellName || 'wind-line');
    const angle = Math.atan2(dy, dx);
    for (let i = 0; i < 36; i++) {
        const life = loopLife(progress, seededRandom(seed + i * 4.6), 1 + i % 2);
        const side = (seededRandom(seed + i * 7.9) - 0.5) * gridSize * 1.15;
        const px = sx + dx * life + nx * side;
        const py = sy + dy * life + ny * side;
        const particleAlpha = alpha * Math.sin(life * Math.PI) * 0.58;
        drawGlowParticle(ctx, px, py, gridSize * (0.022 + i % 3 * 0.007), i % 4 ? config.primary : config.secondary, particleAlpha, config.secondary);
        if (i % 6 === 0) drawSpark(ctx, px, py, angle, gridSize * 0.24, config.secondary, particleAlpha * 0.8, gridSize * 0.018);
    }
    ctx.restore();
};

const renderCone = (ctx, params, config, progress, gridSize, offsetX, offsetY, alpha) => {
    const sx = toPixel(params.fromX ?? params.x ?? 0, gridSize, offsetX);
    const sy = toPixel(params.fromY ?? params.y ?? 0, gridSize, offsetY);
    const tx = toPixel(params.toX ?? (params.fromX ?? params.x ?? 0) + (params.length || config.length || 12), gridSize, offsetX);
    const ty = toPixel(params.toY ?? params.fromY ?? params.y ?? 0, gridSize, offsetY);
    const angle = Math.atan2(ty - sy, tx - sx);
    const length = (params.length || config.length || 12) * gridSize;
    const halfAngle = Math.PI * 0.22;
    const seed = stringSeed(params.spellName || 'cone');

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = colorWithAlpha(config.primary, alpha * 0.08);
    ctx.strokeStyle = colorWithAlpha(config.secondary, alpha * 0.36);
    ctx.lineWidth = gridSize * 0.022;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.arc(sx, sy, length, angle - halfAngle, angle + halfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 52; i++) {
        const life = loopLife(progress, seededRandom(seed + i * 4.2), 1 + i % 2);
        const particleAngle = angle + (seededRandom(seed + i * 7.8) - 0.5) * halfAngle * 1.8;
        const distance = length * life;
        const px = sx + Math.cos(particleAngle) * distance;
        const py = sy + Math.sin(particleAngle) * distance;
        const particleAlpha = alpha * Math.sin(life * Math.PI) * 0.66;
        drawGlowParticle(ctx, px, py, gridSize * (0.025 + i % 3 * 0.008), i % 4 ? config.primary : config.secondary, particleAlpha, config.secondary);
        if (i % 5 === 0) drawSpark(ctx, px, py, particleAngle, gridSize * 0.22, config.secondary, particleAlpha * 0.75, gridSize * 0.018);
    }
    ctx.restore();
};

const renderAreaTrap = (ctx, params, config, progress, gridSize, offsetX, offsetY, alpha) => {
    const x = toPixel(params.x ?? params.toX ?? 0, gridSize, offsetX);
    const y = toPixel(params.y ?? params.toY ?? 0, gridSize, offsetY);
    const radius = (params.radius || config.radius) * gridSize;
    drawSoftField(ctx, x, y, radius, config.primary, config.secondary, alpha * 0.12);
    drawSegmentedRing(ctx, x, y, radius, loopPhase(progress, 1 / 12), config.secondary, alpha * 0.4, 24, gridSize * 0.022);
    for (let i = 0; i < 4; i++) {
        const angle = i / 4 * TAU;
        const px = x + Math.cos(angle) * gridSize * 0.5;
        const py = y + Math.sin(angle) * gridSize * 0.5;
        drawSymbol(ctx, config.symbol, px, py, gridSize * 0.18, angle + Math.PI / 2, config.primary, config.secondary, alpha);
    }
};

export const renderLowLevelSpellEffect = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const config = LOW_LEVEL_SPELL_ANIMATIONS[params.spellName] || MID_LEVEL_SPELL_ANIMATIONS[params.spellName];
    if (!config || (progress > 1 && !params.persistent)) return false;
    const normalizedProgress = clamp01(progress);
    const alpha = effectAlpha(params, normalizedProgress);
    if (alpha <= 0) return true;
    const color = params.color || config.primary;
    const secondaryColor = params.secondaryColor || config.secondary;
    const resolved = { ...config, ...params, color, secondaryColor };

    if (config.motif === 'wind-line') {
        renderWindLine(ctx, resolved, config, normalizedProgress, gridSize, offsetX, offsetY, alpha);
        return true;
    }
    if (config.motif === 'cone') {
        renderCone(ctx, resolved, config, normalizedProgress, gridSize, offsetX, offsetY, alpha);
        return true;
    }
    if (config.motif === 'trap') {
        renderAreaTrap(ctx, resolved, config, normalizedProgress, gridSize, offsetX, offsetY, alpha);
        return true;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawCastThread(ctx, resolved, normalizedProgress, gridSize, offsetX, offsetY, color, secondaryColor, alpha);

    const targets = resolved.targets?.length
        ? resolved.targets.slice(0, config.targetCount || 16)
        : [{ x: resolved.x ?? resolved.toX ?? resolved.fromX ?? 0, y: resolved.y ?? resolved.toY ?? resolved.fromY ?? 0 }];

    for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const target = targets[targetIndex];
        const x = toPixel(target.x, gridSize, offsetX);
        const y = toPixel(target.y, gridSize, offsetY);
        const radius = (resolved.displayRadius || resolved.radius || config.radius || 1) * gridSize;
        const tokenRadius = Math.min(radius, gridSize * (config.placement === 'area' ? 0.48 : 0.55));
        const seed = stringSeed(`${params.spellName}:${targetIndex}`);
        const pulse = 0.82 + Math.sin(loopPhase(normalizedProgress, 2) + targetIndex) * 0.12;
        const dark = ['poison', 'drain', 'control', 'illusion'].includes(config.motif);

        if (config.placement === 'area' && (resolved.width || config.width)) {
            drawRectField(
                ctx,
                x,
                y,
                (resolved.width || config.width) * gridSize,
                (resolved.height || config.height || resolved.width || config.width) * gridSize,
                color,
                secondaryColor,
                alpha,
                normalizedProgress
            );
        } else if (['area', 'caster'].includes(config.placement) && radius > gridSize * 1.2) {
            drawSoftField(ctx, x, y, radius, color, secondaryColor, alpha * 0.18, dark);
            drawSegmentedRing(ctx, x, y, radius, loopPhase(normalizedProgress, 1 / 12), secondaryColor, alpha * 0.42, 24, gridSize * 0.022);
        } else {
            drawSoftField(ctx, x, y, tokenRadius * 1.35, color, secondaryColor, alpha * 0.22, dark);
            drawSegmentedRing(ctx, x, y, tokenRadius, loopPhase(normalizedProgress, targetIndex % 2 ? -0.125 : 0.125), secondaryColor, alpha * 0.5, 16, gridSize * 0.024);
        }

        if (config.motif === 'detection' || config.motif === 'divination' || config.motif === 'mark') {
            const scanAngle = loopPhase(normalizedProgress);
            ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.52);
            ctx.lineWidth = gridSize * 0.024;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(scanAngle) * radius * 0.92, y + Math.sin(scanAngle) * radius * 0.92);
            ctx.stroke();
            drawMotes(ctx, x, y, radius * 0.88, normalizedProgress, seed, config.placement === 'caster' ? 20 : 12, color, secondaryColor, alpha);
        } else if (config.motif === 'control') {
            const waveRadius = config.placement === 'area' ? radius : tokenRadius;
            for (let wave = 0; wave < 6; wave++) {
                const life = loopLife(normalizedProgress, wave / 6, 1);
                ctx.strokeStyle = colorWithAlpha(wave % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.38);
                ctx.lineWidth = gridSize * 0.018;
                ctx.beginPath();
                ctx.arc(x, y, waveRadius * (0.12 + life * 0.84), 0, TAU);
                ctx.stroke();
            }
            drawMotes(ctx, x, y, waveRadius * 0.88, normalizedProgress, seed, config.placement === 'area' ? 18 : 10, color, secondaryColor, alpha);
        } else if (config.motif === 'movement' || config.motif === 'descent') {
            for (let stream = 0; stream < 10; stream++) {
                const life = loopLife(normalizedProgress, stream / 10 + targetIndex * 0.07, 1);
                const direction = config.motif === 'descent' ? -1 : 1;
                const px = x - direction * life * gridSize * 0.85 + (stream % 3 - 1) * gridSize * 0.1;
                const py = y + (seededRandom(seed + stream) - 0.5) * gridSize * 0.7;
                drawGlowParticle(ctx, px, py, gridSize * 0.028, stream % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.52, secondaryColor);
            }
        } else if (config.motif === 'water' || config.motif === 'water-field') {
            for (let ripple = 0; ripple < 3; ripple++) {
                const life = loopLife(normalizedProgress, ripple / 3, 1);
                ctx.strokeStyle = colorWithAlpha(ripple % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.5);
                ctx.lineWidth = gridSize * 0.018;
                ctx.beginPath();
                ctx.ellipse(x, y, tokenRadius * (0.35 + life * 0.75), tokenRadius * (0.15 + life * 0.32), 0, 0, TAU);
                ctx.stroke();
            }
        } else if (config.motif === 'illusion' || config.motif === 'transform') {
            for (let ghost = -1; ghost <= 1; ghost += 2) {
                const sway = Math.sin(loopPhase(normalizedProgress) + ghost) * gridSize * 0.1;
                drawSymbol(ctx, config.symbol, x + ghost * tokenRadius * 0.46 + sway, y, gridSize * 0.17, loopPhase(normalizedProgress, ghost), color, secondaryColor, alpha * 0.32);
            }
        } else if (config.motif === 'speech' || config.motif === 'command' || config.motif === 'influence') {
            for (let wave = 0; wave < 4; wave++) {
                const life = loopLife(normalizedProgress, wave / 4, 1);
                ctx.strokeStyle = colorWithAlpha(wave % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.46);
                ctx.lineWidth = gridSize * 0.018;
                ctx.beginPath();
                ctx.arc(x, y, tokenRadius * (0.35 + life * 0.82), -0.72, 0.72);
                ctx.stroke();
            }
        } else if (config.motif === 'smite' || config.motif === 'weapon' || config.motif === 'duel') {
            for (let spark = 0; spark < 12; spark++) {
                const angle = spark / 12 * TAU + loopPhase(normalizedProgress, spark % 2 ? -1 : 1);
                const sx = x + Math.cos(angle) * tokenRadius * 0.84;
                const sy = y + Math.sin(angle) * tokenRadius * 0.84;
                drawSpark(ctx, sx, sy, angle, gridSize * (0.24 + spark % 3 * 0.04), spark % 3 ? color : secondaryColor, alpha * 0.72, gridSize * 0.024);
                if (spark % 3 === 0) drawGlowParticle(ctx, sx, sy, gridSize * 0.032, color, alpha * 0.58, secondaryColor);
            }
            if (config.motif === 'smite') {
                for (let ring = 0; ring < 3; ring++) {
                    const life = loopLife(normalizedProgress, ring / 3, 1);
                    ctx.strokeStyle = colorWithAlpha(ring % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.48);
                    ctx.lineWidth = gridSize * 0.022;
                    ctx.beginPath();
                    ctx.arc(x, y, tokenRadius * (0.55 + life * 0.78), 0, TAU);
                    ctx.stroke();
                }
            }
        } else if (config.motif === 'summon' || config.motif === 'summon-swarm' || config.motif === 'summon-reach') {
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = colorWithAlpha('#060914', alpha * 0.76);
            ctx.beginPath();
            ctx.arc(x, y, gridSize * 0.42, 0, TAU);
            ctx.fill();
            ctx.restore();
            drawSegmentedRing(ctx, x, y, gridSize * 0.46, loopPhase(normalizedProgress, -0.125), color, alpha * 0.68, 16, gridSize * 0.024);
            if (config.motif === 'summon-swarm') {
                for (let summon = 0; summon < 4; summon++) {
                    const angle = summon / 4 * TAU + loopPhase(normalizedProgress, 0.25);
                    const px = x + Math.cos(angle) * gridSize * 0.72;
                    const py = y + Math.sin(angle) * gridSize * 0.72;
                    ctx.fillStyle = colorWithAlpha('#060914', alpha * 0.68);
                    ctx.beginPath();
                    ctx.arc(px, py, gridSize * 0.22, 0, TAU);
                    ctx.fill();
                    drawSymbol(ctx, config.symbol, px, py, gridSize * 0.11, angle, secondaryColor, '#ffffff', alpha * 0.72);
                }
            }
        } else if (config.motif === 'cleanse' || config.motif === 'healing' || config.motif === 'stabilize') {
            for (let mote = 0; mote < 12; mote++) {
                const life = loopLife(normalizedProgress, mote / 12, 1);
                const px = x + (seededRandom(seed + mote * 2.4) - 0.5) * tokenRadius * 1.4;
                const py = y + tokenRadius * 0.65 - life * tokenRadius * 1.6;
                drawGlowParticle(ctx, px, py, gridSize * 0.028, mote % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.58, secondaryColor);
            }
        } else {
            drawMotes(ctx, x, y, Math.max(tokenRadius, radius * 0.84), normalizedProgress, seed, config.placement === 'area' ? 20 : 12, color, secondaryColor, alpha);
        }

        const isSummon = ['summon', 'summon-swarm', 'summon-reach'].includes(config.motif);
        const largeSymbol = isSummon || ['smite', 'weapon', 'duel'].includes(config.motif);
        const symbolSize = gridSize * (isSummon ? 0.34 : largeSymbol ? 0.29 : 0.18) * pulse;
        const symbolColor = isSummon ? secondaryColor : color;
        const symbolCore = isSummon ? '#ffffff' : secondaryColor;
        drawSymbol(ctx, config.symbol, x, y, symbolSize, loopPhase(normalizedProgress, config.motif === 'detection' ? 1 : 0), symbolColor, symbolCore, alpha);
    }
    ctx.restore();
    return true;
};
