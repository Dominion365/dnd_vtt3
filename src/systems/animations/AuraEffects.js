import { colorWithAlpha, drawGlowParticle, drawSpark, loopLife, loopPhase, seededRandom } from './ParticleUtils.js';

export const renderAuraSpin = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.8;
    const color = params.color || '#ff6b22';
    const secondaryColor = params.secondaryColor || '#ffd166';
    const opacity = params.persistent
        ? 0.72 + Math.sin(loopPhase(progress)) * 0.16
        : 1 - Math.abs(0.5 - progress) * 2;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.strokeStyle = colorWithAlpha(secondaryColor, opacity * 0.34);
    ctx.lineWidth = gridSize * 0.025;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 32; i++) {
        const seed = i * 7.3 + 18.6;
        const angle = loopPhase(progress, 1 + (i % 3)) + seededRandom(seed) * Math.PI * 2;
        const lane = radius * (0.54 + seededRandom(seed + 2.1) * 0.44);
        const pulse = 0.5 + Math.sin(loopPhase(progress, 2 + (i % 2)) + i) * 0.5;
        const px = x + Math.cos(angle) * lane;
        const py = y + Math.sin(angle) * lane * 0.78;
        const alpha = opacity * (0.28 + pulse * 0.48);

        drawGlowParticle(ctx, px, py, gridSize * (0.035 + pulse * 0.055), i % 4 === 0 ? secondaryColor : color, alpha, '#fff7d6');
        if (i % 6 === 0) {
            drawSpark(ctx, px, py, angle + Math.PI / 2, gridSize * (0.12 + pulse * 0.14), secondaryColor, alpha * 0.7, gridSize * 0.014);
        }
    }
    ctx.restore();
};

export const renderSpiritGuardians = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = (params.radius || 3) * gridSize;
    const color = params.color || '#aaddff';
    const secondaryColor = params.secondaryColor || '#ffffff';
    const opacity = params.persistent ? 1 : (progress < 0.16 ? progress / 0.16 : (progress > 0.84 ? (1 - progress) / 0.16 : 1));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const pulse = 0.55 + Math.sin(progress * Math.PI * 8) * 0.18;
    const ringGradient = ctx.createRadialGradient(x, y, radius * 0.28, x, y, radius * 1.08);
    ringGradient.addColorStop(0, colorWithAlpha(color, 0));
    ringGradient.addColorStop(0.58, colorWithAlpha(color, opacity * 0.045));
    ringGradient.addColorStop(0.82, colorWithAlpha(secondaryColor, opacity * 0.11 * pulse));
    ringGradient.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = ringGradient;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
        const ringRadius = radius * (0.62 + i * 0.13);
        const start = loopPhase(progress, 1 + i) + i * 1.2;
        const span = Math.PI * (0.22 + seededRandom(i + 3.8) * 0.22);
        ctx.globalAlpha = opacity * (0.16 - i * 0.025);
        ctx.strokeStyle = i % 2 === 0 ? secondaryColor : color;
        ctx.lineWidth = gridSize * (0.015 + i * 0.004);
        ctx.shadowColor = secondaryColor;
        ctx.shadowBlur = gridSize * 0.12;
        ctx.beginPath();
        ctx.arc(x, y, ringRadius, start, start + span);
        ctx.stroke();
    }

    ctx.shadowColor = color;
    ctx.shadowBlur = gridSize * 0.1;
    const drawMote = (px, py, size, fill, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    };

    const guardianCount = 5;
    for (let i = 0; i < guardianCount; i++) {
        const baseAngle = (i / guardianCount) * Math.PI * 2;
        const angle = baseAngle + loopPhase(progress) + Math.sin(loopPhase(progress, 2) + i) * 0.12;
        const dist = radius * (0.76 + seededRandom(i + 41.7) * 0.22);
        const sx = x + Math.cos(angle) * dist;
        const sy = y + Math.sin(angle) * dist;
        const tangent = angle + Math.PI / 2;
        const clusterAlpha = opacity * (0.55 + Math.sin(loopPhase(progress, 2) + i) * 0.18);

        drawGlowParticle(ctx, sx, sy, gridSize * 0.11, secondaryColor, clusterAlpha * 0.42, secondaryColor);

        for (let j = 0; j < 7; j++) {
            const spread = (seededRandom(i * 31 + j * 5.1) - 0.5) * gridSize * 0.36;
            const wing = (j % 2 === 0 ? -1 : 1) * gridSize * (0.08 + seededRandom(i * 13 + j) * 0.2);
            const forward = (seededRandom(i * 17 + j * 2.4) - 0.5) * gridSize * 0.28;
            const flutter = Math.sin(loopPhase(progress, 3) + i * 2 + j) * gridSize * 0.055;
            const px = sx + Math.cos(tangent) * forward + Math.cos(angle) * (wing + flutter) + Math.cos(tangent + Math.PI / 2) * spread * 0.25;
            const py = sy + Math.sin(tangent) * forward + Math.sin(angle) * (wing + flutter) + Math.sin(tangent + Math.PI / 2) * spread * 0.25;
            const size = gridSize * (0.025 + seededRandom(i * 23 + j * 6.2) * 0.035);
            drawMote(px, py, size, j % 3 === 0 ? secondaryColor : color, clusterAlpha * (0.5 + seededRandom(j + i) * 0.28));
        }

        for (let t = 0; t < 3; t++) {
            const tail = gridSize * (0.16 + t * 0.13);
            const tailWave = Math.sin(loopPhase(progress, 2) + i + t);
            const px = sx - Math.cos(tangent) * tail + Math.cos(angle) * tailWave * gridSize * 0.06;
            const py = sy - Math.sin(tangent) * tail + Math.sin(angle) * tailWave * gridSize * 0.06;
            drawMote(px, py, gridSize * (0.028 - t * 0.003), color, clusterAlpha * (0.34 - t * 0.07));
        }
    }

    ctx.shadowBlur = gridSize * 0.06;
    const moteCount = 44;
    for (let i = 0; i < moteCount; i++) {
        const lane = seededRandom(i + 83.4);
        const drift = loopLife(progress, seededRandom(i + 90.1), 1 + (i % 2));
        const angle = drift * Math.PI * 2 + seededRandom(i + 94.2) * 0.28;
        const dist = radius * (0.28 + seededRandom(i + 101.9) * 0.78);
        const orbit = angle + loopPhase(progress, lane > 0.5 ? 1 : -1);
        const px = x + Math.cos(orbit) * dist;
        const py = y + Math.sin(orbit) * dist;
        const alpha = opacity * (0.18 + seededRandom(i + 107.6) * 0.32) * Math.sin(drift * Math.PI);
        const size = gridSize * (0.014 + seededRandom(i + 113.2) * 0.028);
        drawMote(px, py, size, i % 4 === 0 ? secondaryColor : color, alpha);
        if (i % 17 === 0) {
            drawSpark(ctx, px, py, orbit + Math.PI / 2, gridSize * 0.12, secondaryColor, alpha * 0.7, gridSize * 0.015);
        }
    }

    ctx.restore();
};

// Spell Charge Effects
export const renderSpellChargeAura = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    
    // Ring radius - orbit AROUND the token, not inside it
    // Token is roughly gridSize * 0.4 in radius, so orbit outside that
    const innerRadius = gridSize * 0.55; // Just outside the token
    const outerRadius = gridSize * 0.75; // Outer edge of orbit ring

    // Growing intensity - starts weak, grows stronger throughout the animation
    // Eased curve for more dramatic buildup
    const intensity = Math.pow(progress, 0.7); // Grows from 0 to 1, faster at start
    const opacity = Math.min(1, intensity * 1.2); // Slightly boost opacity
    
    // Rotation speed increases as spell charges
    const rotationSpeed = 2 + progress * 6; // Gets faster over time
    const rotation = progress * Math.PI * rotationSpeed;

    ctx.save();

    // Outer ring glow (grows with intensity) - positioned AROUND the token
    if (intensity > 0.1) {
        const glowRadius = outerRadius + (intensity * gridSize * 0.3);
        const glowGradient = ctx.createRadialGradient(x, y, innerRadius * 0.8, x, y, glowRadius);
        glowGradient.addColorStop(0, 'rgba(0, 0, 0, 0)'); // Transparent center - don't cover token
        glowGradient.addColorStop(0.3, `rgba(${hexToRgbValues(params.color || '#00ffff')}, ${opacity * 0.1})`);
        glowGradient.addColorStop(0.6, `rgba(${hexToRgbValues(params.color || '#00ffff')}, ${opacity * 0.3})`);
        glowGradient.addColorStop(0.85, `rgba(${hexToRgbValues(params.secondaryColor || '#ffffff')}, ${opacity * 0.2})`);
        glowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
    }

    // Main orbiting particles - these orbit AROUND the token in a ring
    const particleCount = 16 + Math.floor(intensity * 8); // More particles as it charges
    for (let i = 0; i < particleCount; i++) {
        const baseAngle = (i / particleCount) * Math.PI * 2;
        const angle = baseAngle + rotation;
        
        // Particles stay in the ring around the token
        const wobble = Math.sin(progress * 8 + i * 1.5) * gridSize * 0.08;
        const orbitRadius = innerRadius + (outerRadius - innerRadius) * 0.5 + wobble;
        
        const particleX = x + Math.cos(angle) * orbitRadius;
        const particleY = y + Math.sin(angle) * orbitRadius;
        
        // Particle size grows with intensity
        const baseSize = 2 + intensity * 3;
        const sizeVariation = Math.sin(progress * 10 + i * 2) * 1.5;
        const particleSize = baseSize + sizeVariation;

        // Particle brightness varies
        const particleOpacity = opacity * (0.6 + Math.sin(progress * 12 + i) * 0.4);
        
        ctx.globalAlpha = particleOpacity;
        ctx.fillStyle = params.color || '#00ffff';
        ctx.shadowColor = params.color || '#00ffff';
        ctx.shadowBlur = 5 + intensity * 10;
        
        ctx.beginPath();
        ctx.arc(particleX, particleY, particleSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // Secondary layer - smaller, faster particles in opposite direction
    const secondaryCount = 8 + Math.floor(intensity * 6);
    for (let i = 0; i < secondaryCount; i++) {
        const baseAngle = (i / secondaryCount) * Math.PI * 2;
        const angle = baseAngle - rotation * 1.5; // Opposite direction, faster
        
        const wobble = Math.cos(progress * 6 + i * 2) * gridSize * 0.05;
        const orbitRadius = innerRadius + wobble;
        
        const particleX = x + Math.cos(angle) * orbitRadius;
        const particleY = y + Math.sin(angle) * orbitRadius;
        
        const particleSize = 1.5 + intensity * 2;
        const particleOpacity = opacity * (0.4 + Math.sin(progress * 8 + i) * 0.3);
        
        ctx.globalAlpha = particleOpacity;
        ctx.fillStyle = params.secondaryColor || '#ffffff';
        ctx.shadowColor = params.secondaryColor || '#ffffff';
        ctx.shadowBlur = 3 + intensity * 5;
        
        ctx.beginPath();
        ctx.arc(particleX, particleY, particleSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // Sparkle/energy trails connecting particles (appears as intensity grows)
    if (intensity > 0.3) {
        ctx.globalAlpha = (intensity - 0.3) * 0.5;
        ctx.strokeStyle = params.secondaryColor || '#ffffff';
        ctx.lineWidth = 1 + intensity;
        ctx.shadowBlur = 8;
        
        for (let i = 0; i < 4; i++) {
            const startAngle = rotation + (i / 4) * Math.PI * 2;
            const arcLength = Math.PI * 0.4 * intensity;
            
            ctx.beginPath();
            ctx.arc(x, y, (innerRadius + outerRadius) * 0.5, startAngle, startAngle + arcLength);
            ctx.stroke();
        }
    }

    ctx.restore();
};

// Helper to convert hex to rgb values string
function hexToRgbValues(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result 
        ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
        : '255, 255, 255';
}

export const renderSpellChargeVortex = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.2;

    // Accelerating vortex - starts slow, gets faster
    const speedFactor = progress < 0.5 ? progress * 2 : 1 + (progress - 0.5) * 2;
    const opacity = progress < 0.2 ? progress / 0.2 : 1;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);

    // Spiral arms
    const arms = 8;
    const particleCount = 16;

    for (let i = 0; i < particleCount; i++) {
        const armIndex = i % arms;
        const armProgress = (i / particleCount) + progress * speedFactor * 2;

        const angle = armProgress * Math.PI * 2;
        const distance = radius * (0.2 + (armIndex / arms) * 0.8);

        const px = Math.cos(angle) * distance;
        const py = Math.sin(angle) * distance;
        const size = 1.5 + (armIndex / arms) * 2;

        // Color varies based on distance from center
        const colorIntensity = distance / radius;
        const particleColor = `rgba(${hexToRgb(params.color || '#00ffff').r}, ${hexToRgb(params.color || '#00ffff').g}, ${hexToRgb(params.color || '#00ffff').b}, ${0.6 + colorIntensity * 0.4})`;

        ctx.fillStyle = particleColor;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

// Helper function for hex to rgb conversion
function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : { r: 255, g: 255, b: 255 };
}

export const renderSpellChargeRunes = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.0;

    // Fade in, sustain, fade out
    const opacity = progress < 0.3 ? progress / 0.3 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);
    const rotation = progress * Math.PI * 2;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Draw arcane runes in a circle
    const runeCount = 8;
    const runeSize = gridSize * 0.15;

    for (let i = 0; i < runeCount; i++) {
        const angle = (i / runeCount) * Math.PI * 2;
        const distance = radius * 0.8;

        ctx.save();
        ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
        ctx.rotate(-rotation + angle);

        // Draw a simple rune symbol
        const glowIntensity = 0.5 + Math.sin(progress * 6 + i) * 0.5;
        ctx.fillStyle = params.color || '#00ffff';
        ctx.shadowColor = params.secondaryColor || '#ffffff';
        ctx.shadowBlur = 10 * glowIntensity;

        // Rune shape - a circle with some lines
        ctx.beginPath();
        ctx.arc(0, 0, runeSize * 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Lines
        ctx.lineWidth = 2;
        ctx.strokeStyle = params.secondaryColor || '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-runeSize * 0.3, -runeSize * 0.3);
        ctx.lineTo(runeSize * 0.3, runeSize * 0.3);
        ctx.moveTo(-runeSize * 0.3, runeSize * 0.3);
        ctx.lineTo(runeSize * 0.3, -runeSize * 0.3);
        ctx.stroke();

        ctx.restore();
    }

    // Center glow
    const centerGlowSize = radius * 0.3 * (0.5 + Math.sin(progress * 4) * 0.5);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, centerGlowSize);
    gradient.addColorStop(0, params.secondaryColor || '#ffffff');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, centerGlowSize, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderSpellChargeSurge = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.5;

    // Rising surge effect
    const surgeHeight = progress * gridSize * 2;
    const opacity = progress < 0.1 ? progress / 0.1 : 1;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Ground particles that rise
    const particleCount = 20;
    for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const distance = radius * (0.5 + Math.sin(progress * 4 + i) * 0.3);
        const heightProgress = Math.min(1, progress * 1.5 + (i / particleCount) * 0.3);

        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance - surgeHeight * heightProgress;
        const size = 2 + Math.sin(progress * 6 + i) * 1.5;

        // Color varies with height
        const heightFactor = heightProgress;
        const particleColor = `rgba(${hexToRgb(params.color || '#00ffff').r}, ${hexToRgb(params.color || '#00ffff').g}, ${hexToRgb(params.color || '#00ffff').b}, ${0.7 + heightFactor * 0.3})`;

        ctx.fillStyle = particleColor;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }

    // Central energy core
    const coreSize = gridSize * 0.3 * (0.7 + Math.sin(progress * 3) * 0.3);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, coreSize);
    gradient.addColorStop(0, params.secondaryColor || '#ffffff');
    gradient.addColorStop(0.7, params.color || '#00ffff');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, coreSize, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

export const renderSpellChargeRadiance = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.8;

    // Descending light beam with increasing intensity
    const beamHeight = progress * gridSize * 4;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.9 ? (1 - progress) / 0.1 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;

    // Beam from above
    if (progress > 0.1) {
        const gradient = ctx.createLinearGradient(x, y - beamHeight, x, y);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gradient.addColorStop(0.3, params.secondaryColor || '#ffffff');
        gradient.addColorStop(0.7, params.color || '#ffd700');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(x - radius * 0.3, y - beamHeight, radius * 0.6, beamHeight);
    }

    // Radiant particles spreading outward
    const particleCount = 16;
    for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const distance = radius * (0.3 + (progress * 0.7) * (0.8 + Math.sin(i) * 0.2));
        const spreadProgress = Math.max(0, progress - 0.3) / 0.7;

        const px = x + Math.cos(angle) * distance * spreadProgress;
        const py = y + Math.sin(angle) * distance * spreadProgress;
        const size = 2 + Math.sin(progress * 5 + i) * 1;

        ctx.fillStyle = params.secondaryColor || '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }

    // Central glow
    const centerSize = gridSize * 0.4 * (0.6 + Math.sin(progress * 2) * 0.4);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, centerSize);
    gradient.addColorStop(0, params.secondaryColor || '#ffffff');
    gradient.addColorStop(0.8, params.color || '#ffd700');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, centerSize, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};
