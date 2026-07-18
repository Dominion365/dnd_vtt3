import { CLASS_ABILITY_ANIMATIONS } from '../../data/classAbilityAnimations.js';
import { clamp01, colorWithAlpha, drawGlowParticle, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

const TAU = Math.PI * 2;
const toPixel = (value, gridSize, offset) => value * gridSize + offset;

const stringSeed = (value = 'ability') => {
    let seed = 29;
    for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) % 100003;
    return seed;
};

const getAlpha = (params, progress) => {
    if (params.persistent) return 1;
    if (progress < 0.12) return progress / 0.12;
    if (progress > 0.76) return Math.max(0, (1 - progress) / 0.24);
    return 1;
};

const drawRing = (ctx, x, y, radius, rotation, color, alpha, segments = 16, width = 2) => {
    ctx.strokeStyle = colorWithAlpha(color, alpha);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (let i = 0; i < segments; i++) {
        const start = rotation + i / segments * TAU;
        ctx.beginPath();
        ctx.arc(x, y, radius, start, start + TAU / segments * 0.54);
        ctx.stroke();
    }
};

const drawField = (ctx, x, y, radius, color, secondaryColor, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, colorWithAlpha(secondaryColor, alpha * 0.16));
    gradient.addColorStop(0.55, colorWithAlpha(color, alpha * 0.12));
    gradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
};

const drawIcon = (ctx, symbol, x, y, size, rotation, color, secondaryColor, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.9);
    ctx.fillStyle = colorWithAlpha(color, alpha * 0.42);
    ctx.lineWidth = Math.max(1.2, size * 0.11);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (symbol) {
        case 'rage':
            for (let spike = 0; spike < 8; spike++) {
                const angle = spike / 8 * TAU;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * size * 0.42, Math.sin(angle) * size * 0.42);
                ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.34, 0, TAU);
            ctx.fill();
            break;
        case 'swords':
            for (const side of [-1, 1]) {
                ctx.save();
                ctx.rotate(side * 0.7);
                ctx.beginPath();
                ctx.moveTo(0, size);
                ctx.lineTo(0, -size * 0.75);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-size * 0.28, size * 0.42);
                ctx.lineTo(size * 0.28, size * 0.42);
                ctx.stroke();
                ctx.restore();
            }
            break;
        case 'note':
            ctx.beginPath();
            ctx.moveTo(size * 0.3, size * 0.55);
            ctx.lineTo(size * 0.3, -size);
            ctx.lineTo(size * 0.82, -size * 0.72);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, size * 0.62, size * 0.34, 0, TAU);
            ctx.fill();
            break;
        case 'sun':
        case 'cross':
            if (symbol === 'cross') {
                ctx.fillRect(-size * 0.2, -size, size * 0.4, size * 2);
                ctx.fillRect(-size, -size * 0.2, size * 2, size * 0.4);
            } else {
                for (let ray = 0; ray < 8; ray++) {
                    const angle = ray / 8 * TAU;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(angle) * size * 0.42, Math.sin(angle) * size * 0.42);
                    ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
                    ctx.stroke();
                }
                ctx.beginPath();
                ctx.arc(0, 0, size * 0.3, 0, TAU);
                ctx.fill();
            }
            break;
        case 'paw':
            ctx.beginPath();
            ctx.ellipse(0, size * 0.28, size * 0.5, size * 0.42, 0, 0, TAU);
            ctx.fill();
            ctx.stroke();
            for (let toe = -1; toe <= 1; toe++) {
                ctx.beginPath();
                ctx.arc(toe * size * 0.46, -size * 0.38, size * 0.2, 0, TAU);
                ctx.fill();
                ctx.stroke();
            }
            break;
        case 'shield':
            ctx.beginPath();
            ctx.moveTo(0, -size);
            ctx.lineTo(size * 0.75, -size * 0.55);
            ctx.lineTo(size * 0.55, size * 0.5);
            ctx.lineTo(0, size);
            ctx.lineTo(-size * 0.55, size * 0.5);
            ctx.lineTo(-size * 0.75, -size * 0.55);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
        case 'wind':
        case 'arc':
            for (let arc = 0; arc < 3; arc++) {
                ctx.beginPath();
                ctx.arc(-size * 0.5, 0, size * (0.45 + arc * 0.28), -0.75, 0.75);
                ctx.stroke();
            }
            break;
        case 'bolt':
            ctx.beginPath();
            ctx.moveTo(size * 0.12, -size);
            ctx.lineTo(-size * 0.55, size * 0.08);
            ctx.lineTo(0, size * 0.04);
            ctx.lineTo(-size * 0.12, size);
            ctx.lineTo(size * 0.62, -size * 0.12);
            ctx.lineTo(size * 0.06, -size * 0.08);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
        case 'fist':
            ctx.fillRect(-size * 0.55, -size * 0.2, size * 1.1, size * 0.9);
            for (let finger = -2; finger <= 1; finger++) {
                ctx.strokeRect(finger * size * 0.24, -size * 0.82, size * 0.22, size * 0.64);
            }
            break;
        case 'stun':
            for (let star = 0; star < 4; star++) {
                const angle = star / 4 * TAU;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * size * 0.25, Math.sin(angle) * size * 0.25);
                ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.26, 0, TAU);
            ctx.stroke();
            break;
        case 'hand':
            ctx.strokeRect(-size * 0.42, 0, size * 0.84, size * 0.82);
            for (let finger = -2; finger <= 2; finger++) {
                ctx.beginPath();
                ctx.moveTo(finger * size * 0.19, 0);
                ctx.lineTo(finger * size * 0.19, -size * (0.58 + (2 - Math.abs(finger)) * 0.1));
                ctx.stroke();
            }
            break;
        case 'eye':
        case 'reticle':
            ctx.beginPath();
            ctx.ellipse(0, 0, size, size * 0.5, 0, 0, TAU);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.24, 0, TAU);
            ctx.fill();
            break;
        case 'sword':
        case 'dagger':
        case 'arrow':
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.lineTo(0, -size * 0.75);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -size);
            ctx.lineTo(-size * 0.28, -size * 0.55);
            ctx.lineTo(size * 0.28, -size * 0.55);
            ctx.closePath();
            ctx.fill();
            if (symbol !== 'arrow') {
                ctx.beginPath();
                ctx.moveTo(-size * 0.32, size * 0.42);
                ctx.lineTo(size * 0.32, size * 0.42);
                ctx.stroke();
            }
            break;
        case 'boot':
            ctx.beginPath();
            ctx.moveTo(-size * 0.4, -size);
            ctx.lineTo(size * 0.25, -size);
            ctx.lineTo(size * 0.25, size * 0.28);
            ctx.lineTo(size, size * 0.58);
            ctx.lineTo(size * 0.75, size);
            ctx.lineTo(-size * 0.35, size * 0.78);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
        case 'spiral':
        case 'runes':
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
        case 'mask':
            ctx.beginPath();
            ctx.ellipse(0, 0, size, size * 0.72, 0, 0, TAU);
            ctx.stroke();
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(side * size * 0.35, -size * 0.1, size * 0.2, size * 0.11, 0, 0, TAU);
                ctx.stroke();
            }
            break;
        case 'flame':
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.bezierCurveTo(-size, size * 0.38, -size * 0.5, -size * 0.35, 0, -size);
            ctx.bezierCurveTo(size * 0.42, -size * 0.35, size, size * 0.35, 0, size);
            ctx.fill();
            ctx.stroke();
            break;
        case 'sprout':
            ctx.beginPath();
            ctx.moveTo(0, size);
            ctx.lineTo(0, -size * 0.7);
            ctx.stroke();
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(side * size * 0.38, -size * 0.32, size * 0.42, size * 0.2, side * 0.5, 0, TAU);
                ctx.fill();
                ctx.stroke();
            }
            break;
        default:
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.72, 0, TAU);
            ctx.fill();
            ctx.stroke();
            break;
    }
    ctx.restore();
};

const drawTravel = (ctx, sx, sy, tx, ty, progress, color, secondaryColor, alpha, gridSize, motif) => {
    const dx = tx - sx;
    const dy = ty - sy;
    const distance = Math.hypot(dx, dy) || 1;
    const nx = -dy / distance;
    const ny = dx / distance;
    const travel = clamp01(progress / 0.62);
    for (let i = 0; i < 18; i++) {
        const lag = i / 22;
        const t = clamp01(travel - lag);
        const wave = Math.sin(t * TAU * 2 + i) * gridSize * (motif === 'inspiration' ? 0.14 : 0.07);
        const px = sx + dx * t + nx * wave;
        const py = sy + dy * t + ny * wave;
        drawGlowParticle(ctx, px, py, gridSize * 0.035, i % 3 ? color : secondaryColor, alpha * (1 - lag) * 0.68, secondaryColor);
    }
};

export const renderClassAbilityEffect = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const config = CLASS_ABILITY_ANIMATIONS[params.abilityId];
    if (!config || (progress > 1 && !params.persistent)) return;
    const normalized = clamp01(progress);
    const alpha = getAlpha(params, normalized);
    if (alpha <= 0) return;
    const color = params.color || config.primary;
    const secondaryColor = params.secondaryColor || config.secondary;
    const x = toPixel(params.x ?? params.toX ?? params.fromX ?? 0, gridSize, offsetX);
    const y = toPixel(params.y ?? params.toY ?? params.fromY ?? 0, gridSize, offsetY);
    const fromX = toPixel(params.fromX ?? params.x ?? 0, gridSize, offsetX);
    const fromY = toPixel(params.fromY ?? params.y ?? 0, gridSize, offsetY);
    const radius = (params.radius || config.radius) * gridSize;
    const tokenRadius = Math.min(radius, gridSize * 0.58);
    const seed = stringSeed(params.abilityId);
    const isPersistentRage = params.persistent && config.motif === 'rage';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (config.targetMode === 'target' && (fromX !== x || fromY !== y) && !params.persistent) {
        drawTravel(ctx, fromX, fromY, x, y, normalized, color, secondaryColor, alpha, gridSize, config.motif);
    }

    if (isPersistentRage) {
        drawRing(ctx, x, y, gridSize * 0.7, loopPhase(normalized, 0.08), secondaryColor, alpha * 0.5, 16, gridSize * 0.024);
    } else {
        drawField(ctx, x, y, radius, color, secondaryColor, alpha * (radius > gridSize * 2 ? 0.48 : 0.72));
        drawRing(ctx, x, y, radius > gridSize * 2 ? radius : tokenRadius, loopPhase(normalized, 0.125), secondaryColor, alpha * 0.54, 16, gridSize * 0.026);
    }

    if (config.motif === 'rage') {
        const sparkCount = 24;
        for (let i = 0; i < sparkCount; i++) {
            const life = loopLife(normalized, i / sparkCount, params.persistent ? 1 : 2);
            const angle = seededRandom(seed + i * 4.7) * TAU;
            const distance = isPersistentRage
                ? gridSize * (0.68 + life * 0.34)
                : tokenRadius * (0.42 + life * 1.25);
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            drawSpark(
                ctx,
                px,
                py,
                angle,
                gridSize * (isPersistentRage ? 0.23 : 0.25),
                i % 3 ? color : secondaryColor,
                alpha * Math.sin(life * Math.PI) * (isPersistentRage ? 0.74 : 0.78),
                gridSize * (isPersistentRage ? 0.022 : 0.024)
            );
        }
    } else if (['surge', 'channel', 'turn', 'smite', 'stun'].includes(config.motif)) {
        for (let ring = 0; ring < 4; ring++) {
            const life = loopLife(normalized, ring / 4, params.persistent ? 1 : 2);
            ctx.strokeStyle = colorWithAlpha(ring % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.58);
            ctx.lineWidth = gridSize * 0.025;
            ctx.beginPath();
            ctx.arc(x, y, radius * (0.12 + life * 0.86), 0, TAU);
            ctx.stroke();
        }
    } else if (['movement', 'reckless', 'ambush', 'sneak', 'deflect'].includes(config.motif)) {
        for (let streak = 0; streak < 18; streak++) {
            const life = loopLife(normalized, streak / 18, 1 + streak % 2);
            const angle = config.motif === 'reckless' ? 0 : seededRandom(seed + streak * 5.2) * TAU;
            const px = x - Math.cos(angle) * life * gridSize * 0.9;
            const py = y - Math.sin(angle) * life * gridSize * 0.9 + (seededRandom(seed + streak) - 0.5) * gridSize * 0.45;
            drawSpark(ctx, px, py, angle, gridSize * 0.28, streak % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.62, gridSize * 0.02);
        }
    } else if (['healing', 'recovery', 'dark-blessing'].includes(config.motif)) {
        for (let mote = 0; mote < 18; mote++) {
            const life = loopLife(normalized, mote / 18, 1);
            const px = x + (seededRandom(seed + mote * 3.7) - 0.5) * tokenRadius * 1.5;
            const py = y + tokenRadius * 0.7 - life * tokenRadius * 1.7;
            drawGlowParticle(ctx, px, py, gridSize * 0.032, mote % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.68, secondaryColor);
        }
    } else if (['sense', 'portent', 'mark'].includes(config.motif)) {
        const scan = loopPhase(normalized);
        ctx.strokeStyle = colorWithAlpha(secondaryColor, alpha * 0.58);
        ctx.lineWidth = gridSize * 0.024;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(scan) * radius * 0.9, y + Math.sin(scan) * radius * 0.9);
        ctx.stroke();
    } else if (['metamagic', 'chaos'].includes(config.motif)) {
        drawRing(ctx, x, y, tokenRadius * 0.72, loopPhase(normalized, -0.25), color, alpha * 0.7, 8, gridSize * 0.026);
        for (let mote = 0; mote < 20; mote++) {
            const life = loopLife(normalized, mote / 20, 1 + mote % 2);
            const angle = mote / 20 * TAU + loopPhase(normalized, mote % 2 ? -1 : 1);
            const distance = tokenRadius * (0.45 + life * 0.75);
            drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, gridSize * 0.03, mote % 2 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.62, secondaryColor);
        }
    } else {
        for (let mote = 0; mote < (radius > gridSize * 2 ? 28 : 16); mote++) {
            const life = loopLife(normalized, seededRandom(seed + mote * 4.3), 1 + mote % 2);
            const angle = seededRandom(seed + mote * 7.1) * TAU + loopPhase(normalized, mote % 2 ? -1 : 1);
            const distance = radius * (0.2 + seededRandom(seed + mote * 2.8) * 0.75);
            drawGlowParticle(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, gridSize * 0.03, mote % 3 ? color : secondaryColor, alpha * Math.sin(life * Math.PI) * 0.54, secondaryColor);
        }
    }

    if (!isPersistentRage) {
        const iconSize = gridSize * (radius > gridSize * 2 ? 0.24 : 0.3);
        drawIcon(ctx, config.symbol, x, y, iconSize, config.motif === 'portent' ? loopPhase(normalized) : 0, color, secondaryColor, alpha);
    }
    ctx.restore();
};
