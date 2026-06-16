export const renderAuraSpin = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 0.8;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(progress * Math.PI * 4); // Spin 2 times

    const particles = 6;
    for (let i=0; i<particles; i++) {
        const angle = (i / particles) * Math.PI * 2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;

        ctx.fillStyle = params.color;
        ctx.globalAlpha = 1 - Math.abs(0.5 - progress) * 2; // Fade in/out loop

        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
};

export const renderSpiritGuardians = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX;
    const y = params.y * gridSize + offsetY;
    const radius = gridSize * 1.5;
    const opacity = progress < 0.2 ? progress / 0.2 : (progress > 0.8 ? (1 - progress) / 0.2 : 1);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = params.color || '#aaddff';

    // Rotating spirits
    const spirits = 6;
    const rotation = progress * Math.PI * 2;

    for (let i = 0; i < spirits; i++) {
        const angle = (i / spirits) * Math.PI * 2 + rotation;
        const dist = radius + Math.sin(progress * 10 + i) * (gridSize * 0.2);

        const sx = x + Math.cos(angle) * dist;
        const sy = y + Math.sin(angle) * dist;

        // Simple spirit shape (circle with tail)
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();

        // Tail
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(
            x + Math.cos(angle - 0.5) * (dist * 0.8),
            y + Math.sin(angle - 0.5) * (dist * 0.8),
            x + Math.cos(angle - 1) * (dist * 0.5),
            y + Math.sin(angle - 1) * (dist * 0.5)
        );
        ctx.strokeStyle = params.secondaryColor || params.color || '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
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
