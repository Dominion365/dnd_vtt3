/**
 * MeleeEffects.js
 * 
 * Visual effects for melee combat animations in the D&D VTT.
 * Includes sword slashes, claw attacks, bites, and various weapon-specific effects.
 */

/**
 * Renders a sword slash effect at target position
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} params - Animation parameters
 * @param {number} progress - Animation progress (0-1)
 * @param {number} gridSize - Size of grid squares
 * @param {number} offsetX - Canvas X offset
 * @param {number} offsetY - Canvas Y offset
 */
export const renderSwordSlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const baseRadius = (params.radius || gridSize * 0.6);
    
    // Ease-out animation for snappy slash feel
    const easeProgress = 1 - Math.pow(1 - progress, 3);
    const radius = baseRadius * (0.3 + easeProgress * 0.7);
    const opacity = Math.max(0, 1 - progress * 1.5);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    // Main slash arc - curved blade shape
    const slashColor = params.color || '#ffffff';
    const glowColor = params.glowColor || '#88ccff';
    
    // Outer glow
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 15 * opacity;
    
    // Create arc gradient for metallic look
    const gradient = ctx.createLinearGradient(-radius, -radius * 0.3, radius, radius * 0.3);
    gradient.addColorStop(0, `rgba(255, 255, 255, 0)`);
    gradient.addColorStop(0.2, `rgba(200, 220, 255, ${opacity * 0.5})`);
    gradient.addColorStop(0.5, `rgba(255, 255, 255, ${opacity})`);
    gradient.addColorStop(0.8, `rgba(200, 220, 255, ${opacity * 0.5})`);
    gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

    // Draw main slash arc
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 6 + (1 - progress) * 6;
    ctx.lineCap = 'round';

    // Draw sweeping arc
    const startAngle = -Math.PI * 0.6 + easeProgress * Math.PI * 0.2;
    const endAngle = Math.PI * 0.6 - easeProgress * Math.PI * 0.2;
    
    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.stroke();
    
    // Secondary trail for motion blur effect
    if (progress < 0.7) {
        const trailOpacity = opacity * 0.4;
        ctx.strokeStyle = `rgba(180, 200, 255, ${trailOpacity})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, radius * 0.15, radius * 0.85, startAngle, endAngle);
        ctx.stroke();
    }
    
    // Spark particles at slash edges
    if (progress < 0.5) {
        const sparkCount = 3;
        for (let i = 0; i < sparkCount; i++) {
            const angle = startAngle + (endAngle - startAngle) * (i / (sparkCount - 1));
            const sparkX = Math.cos(angle) * radius;
            const sparkY = Math.sin(angle) * radius;
            const sparkSize = (3 - progress * 4) * (0.5 + Math.random() * 0.5);
            
            ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
            ctx.beginPath();
            ctx.arc(sparkX, sparkY, Math.max(0, sparkSize), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

/**
 * Renders a claw slash effect (for creatures like rats, wolves, etc.)
 */
export const renderClawSlash = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.5);
    
    const easeProgress = 1 - Math.pow(1 - progress, 2);
    const opacity = Math.max(0, 1 - progress * 1.3);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || Math.PI * -0.25);

    // Draw 3 claw marks
    const clawColor = params.color || '#ff4444';
    ctx.strokeStyle = `rgba(255, 80, 80, ${opacity})`;
    ctx.shadowColor = clawColor;
    ctx.shadowBlur = 8 * opacity;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    
    const clawSpacing = size * 0.25;
    const clawLength = size * easeProgress;
    
    for (let i = -1; i <= 1; i++) {
        const offsetXClaw = i * clawSpacing;
        ctx.beginPath();
        ctx.moveTo(offsetXClaw - clawLength * 0.4, -clawLength * 0.5);
        ctx.lineTo(offsetXClaw + clawLength * 0.4, clawLength * 0.5);
        ctx.stroke();
    }

    ctx.restore();
};

/**
 * Renders a bite attack effect
 */
export const renderBiteAttack = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.4);
    
    // Chomping motion - close then open
    const chompProgress = progress < 0.3 
        ? progress / 0.3 
        : 1 - ((progress - 0.3) / 0.7);
    const opacity = Math.max(0, 1 - progress);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    const jawAngle = Math.PI * 0.15 * (1 - chompProgress);
    const color = params.color || '#ffffff';
    
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.fillStyle = `rgba(200, 50, 50, ${opacity * 0.6})`;
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 5 * opacity;
    ctx.lineWidth = 2;
    
    // Upper jaw
    ctx.save();
    ctx.rotate(-jawAngle);
    ctx.beginPath();
    ctx.moveTo(-size * 0.3, 0);
    ctx.lineTo(0, -size * 0.5);
    ctx.lineTo(size * 0.3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    
    // Lower jaw
    ctx.save();
    ctx.rotate(jawAngle);
    ctx.beginPath();
    ctx.moveTo(-size * 0.3, 0);
    ctx.lineTo(0, size * 0.5);
    ctx.lineTo(size * 0.3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
};

/**
 * Renders a heavy weapon slam effect (hammers, mauls, greatclubs)
 * Shows a crushing downward impact with shockwave
 */
export const renderHeavySlam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.5);
    
    // Impact timing: weapon comes down fast, impact lingers
    const impactProgress = Math.min(1, progress * 2); // Fast impact
    const shockwaveProgress = Math.max(0, (progress - 0.2) / 0.8); // Delayed shockwave
    const opacity = Math.max(0, 1 - progress * 1.2);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    // Weapon head impact (circular hammer shape)
    if (progress < 0.5) {
        const headSize = size * 0.4 * Math.pow(impactProgress, 0.5);
        const headY = -size * 0.8 * (1 - impactProgress); // Drop from above
        
        // Hammer glow
        ctx.shadowColor = '#ff8844';
        ctx.shadowBlur = 20 * opacity;
        
        // Hammer head
        const gradient = ctx.createRadialGradient(0, headY, 0, 0, headY, headSize);
        gradient.addColorStop(0, `rgba(255, 200, 150, ${opacity})`);
        gradient.addColorStop(0.5, `rgba(180, 120, 80, ${opacity})`);
        gradient.addColorStop(1, `rgba(100, 60, 40, ${opacity * 0.5})`);
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(0, headY, headSize, headSize * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Metallic shine
        ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, headY - headSize * 0.2, headSize * 0.5, -Math.PI * 0.7, -Math.PI * 0.3);
        ctx.stroke();
    }

    // Ground impact shockwave
    if (shockwaveProgress > 0) {
        const waveOpacity = opacity * (1 - shockwaveProgress);
        const waveRadius = size * (0.5 + shockwaveProgress * 1.5);
        
        // Concentric shockwaves
        for (let i = 0; i < 3; i++) {
            const waveOffset = i * 0.15;
            const thisProgress = Math.max(0, shockwaveProgress - waveOffset);
            if (thisProgress > 0) {
                const thisRadius = waveRadius * (0.5 + thisProgress * 0.5);
                const thisOpacity = waveOpacity * (1 - thisProgress) * (1 - i * 0.25);
                
                ctx.strokeStyle = `rgba(255, 180, 100, ${thisOpacity})`;
                ctx.lineWidth = 3 - i;
                ctx.beginPath();
                ctx.arc(0, 0, thisRadius, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        
        // Ground crack lines
        const crackOpacity = opacity * (1 - shockwaveProgress * 0.5);
        ctx.strokeStyle = `rgba(60, 40, 20, ${crackOpacity})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const crackLength = size * 0.3 * (0.5 + Math.random() * 0.5) * shockwaveProgress;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(angle) * crackLength, Math.sin(angle) * crackLength);
            ctx.stroke();
        }
    }

    // Dust particles
    if (progress > 0.15 && progress < 0.8) {
        const dustProgress = (progress - 0.15) / 0.65;
        const dustCount = 8;
        for (let i = 0; i < dustCount; i++) {
            const angle = (i / dustCount) * Math.PI * 2 + Math.sin(i * 1.5) * 0.3;
            const dist = size * 0.3 * dustProgress * (1 + Math.sin(i * 2) * 0.3);
            const dustX = Math.cos(angle) * dist;
            const dustY = Math.sin(angle) * dist - dustProgress * size * 0.3;
            const dustSize = 3 * (1 - dustProgress);
            
            ctx.fillStyle = `rgba(150, 130, 100, ${opacity * (1 - dustProgress)})`;
            ctx.beginPath();
            ctx.arc(dustX, dustY, Math.max(0, dustSize), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

/**
 * Renders a spear/lance thrust effect
 * Shows a forward piercing motion with trail
 */
export const renderSpearThrust = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const length = (params.length || gridSize * 0.8);
    
    // Quick thrust and retract
    const thrustProgress = progress < 0.4 
        ? progress / 0.4 
        : 1 - ((progress - 0.4) / 0.6);
    const easeThrust = 1 - Math.pow(1 - thrustProgress, 3);
    const opacity = Math.max(0, 1 - progress * 1.3);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    // Calculate spear position (starts behind, thrusts forward)
    const spearOffset = length * 0.6 * easeThrust - length * 0.3;

    // Motion trail
    if (progress < 0.5) {
        const trailLength = length * 0.5 * easeThrust;
        const trailGradient = ctx.createLinearGradient(
            spearOffset - trailLength, 0,
            spearOffset, 0
        );
        trailGradient.addColorStop(0, `rgba(200, 200, 220, 0)`);
        trailGradient.addColorStop(1, `rgba(200, 200, 220, ${opacity * 0.4})`);
        
        ctx.strokeStyle = trailGradient;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(spearOffset - trailLength, 0);
        ctx.lineTo(spearOffset, 0);
        ctx.stroke();
    }

    // Spear shaft
    ctx.shadowColor = '#aabbcc';
    ctx.shadowBlur = 8 * opacity;
    
    const shaftGradient = ctx.createLinearGradient(
        spearOffset - length * 0.6, 0,
        spearOffset, 0
    );
    shaftGradient.addColorStop(0, `rgba(120, 80, 50, ${opacity})`);
    shaftGradient.addColorStop(0.9, `rgba(150, 100, 60, ${opacity})`);
    shaftGradient.addColorStop(1, `rgba(180, 180, 200, ${opacity})`);
    
    ctx.strokeStyle = shaftGradient;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(spearOffset - length * 0.6, 0);
    ctx.lineTo(spearOffset, 0);
    ctx.stroke();

    // Spear head (pointed)
    const headLength = length * 0.15;
    ctx.fillStyle = `rgba(200, 200, 220, ${opacity})`;
    ctx.beginPath();
    ctx.moveTo(spearOffset, 0);
    ctx.lineTo(spearOffset + headLength, 0);
    ctx.lineTo(spearOffset, -5);
    ctx.lineTo(spearOffset - headLength * 0.3, 0);
    ctx.lineTo(spearOffset, 5);
    ctx.closePath();
    ctx.fill();

    // Gleam on spear head
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.8})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(spearOffset, -3);
    ctx.lineTo(spearOffset + headLength * 0.7, 0);
    ctx.stroke();

    // Impact sparks at full thrust
    if (progress > 0.25 && progress < 0.55) {
        const sparkProgress = (progress - 0.25) / 0.3;
        const sparkCount = 4;
        for (let i = 0; i < sparkCount; i++) {
            const angle = -Math.PI * 0.3 + (i / sparkCount) * Math.PI * 0.6;
            const dist = length * 0.1 * sparkProgress;
            const sparkX = spearOffset + headLength + Math.cos(angle) * dist;
            const sparkY = Math.sin(angle) * dist;
            
            ctx.fillStyle = `rgba(255, 255, 200, ${opacity * (1 - sparkProgress)})`;
            ctx.beginPath();
            ctx.arc(sparkX, sparkY, 2 * (1 - sparkProgress), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

/**
 * Renders an axe chop effect
 * Shows a diagonal chopping motion with wood chips
 */
export const renderAxeChop = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.5);
    
    // Swinging arc motion
    const swingProgress = Math.min(1, progress * 1.5);
    const easeSwing = 1 - Math.pow(1 - swingProgress, 2);
    const opacity = Math.max(0, 1 - progress * 1.2);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    // Starting angle and ending angle for swing
    const startAngle = -Math.PI * 0.7;
    const endAngle = Math.PI * 0.3;
    const currentAngle = startAngle + (endAngle - startAngle) * easeSwing;

    // Swing trail arc
    if (progress < 0.6) {
        const trailOpacity = opacity * 0.5 * (1 - progress / 0.6);
        ctx.strokeStyle = `rgba(180, 180, 200, ${trailOpacity})`;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.7, startAngle, currentAngle);
        ctx.stroke();
    }

    // Axe head position along arc
    const axeX = Math.cos(currentAngle) * size * 0.7;
    const axeY = Math.sin(currentAngle) * size * 0.7;

    // Axe handle
    ctx.save();
    ctx.translate(axeX, axeY);
    ctx.rotate(currentAngle + Math.PI * 0.5);
    
    ctx.shadowColor = '#888888';
    ctx.shadowBlur = 10 * opacity;

    // Handle
    ctx.strokeStyle = `rgba(100, 70, 40, ${opacity})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, size * 0.4);
    ctx.stroke();

    // Axe blade (curved shape)
    const bladeSize = size * 0.25;
    ctx.fillStyle = `rgba(180, 180, 200, ${opacity})`;
    ctx.beginPath();
    ctx.moveTo(-bladeSize * 0.2, 0);
    ctx.quadraticCurveTo(-bladeSize, -bladeSize * 0.5, -bladeSize, -bladeSize);
    ctx.lineTo(-bladeSize * 0.1, -bladeSize * 0.3);
    ctx.lineTo(-bladeSize * 0.2, 0);
    ctx.fill();

    // Blade edge gleam
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.7})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-bladeSize * 0.2, 0);
    ctx.quadraticCurveTo(-bladeSize * 0.8, -bladeSize * 0.4, -bladeSize, -bladeSize);
    ctx.stroke();

    ctx.restore();

    // Wood chip particles on impact
    if (progress > 0.4 && progress < 0.9) {
        const chipProgress = (progress - 0.4) / 0.5;
        const chipCount = 6;
        for (let i = 0; i < chipCount; i++) {
            const chipAngle = endAngle - Math.PI * 0.3 + (i / chipCount) * Math.PI * 0.6;
            const chipDist = size * 0.2 * chipProgress * (1 + Math.sin(i * 3) * 0.4);
            const chipX = axeX + Math.cos(chipAngle) * chipDist;
            const chipY = axeY + Math.sin(chipAngle) * chipDist - chipProgress * size * 0.2;
            const chipSize = (3 - chipProgress * 2) * (0.5 + Math.random() * 0.5);
            
            ctx.fillStyle = `rgba(180, 140, 80, ${opacity * (1 - chipProgress)})`;
            ctx.beginPath();
            ctx.arc(chipX, chipY, Math.max(0, chipSize), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

/**
 * Renders a dagger stab effect
 * Quick forward stabbing motion with blood effect option
 */
export const renderDaggerStab = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.35);
    
    // Very quick stab and retract
    const stabProgress = progress < 0.25 
        ? progress / 0.25 
        : 1 - ((progress - 0.25) / 0.75);
    const easeStab = stabProgress < 0.5 
        ? 2 * stabProgress * stabProgress 
        : 1 - Math.pow(-2 * stabProgress + 2, 2) / 2;
    const opacity = Math.max(0, 1 - progress * 1.4);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    const stabOffset = size * easeStab;

    // Motion blur trail
    if (progress < 0.35) {
        const trailGradient = ctx.createLinearGradient(-size * 0.3, 0, stabOffset, 0);
        trailGradient.addColorStop(0, `rgba(200, 200, 220, 0)`);
        trailGradient.addColorStop(1, `rgba(200, 200, 220, ${opacity * 0.5})`);
        
        ctx.strokeStyle = trailGradient;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-size * 0.3, 0);
        ctx.lineTo(stabOffset, 0);
        ctx.stroke();
    }

    // Dagger blade
    ctx.shadowColor = '#aaaacc';
    ctx.shadowBlur = 6 * opacity;

    const bladeLength = size * 0.6;
    const bladeWidth = size * 0.15;

    // Blade shape
    ctx.fillStyle = `rgba(200, 200, 220, ${opacity})`;
    ctx.beginPath();
    ctx.moveTo(stabOffset - bladeLength, -bladeWidth);
    ctx.lineTo(stabOffset, 0);
    ctx.lineTo(stabOffset - bladeLength, bladeWidth);
    ctx.lineTo(stabOffset - bladeLength * 0.9, 0);
    ctx.closePath();
    ctx.fill();

    // Blade edge highlight
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.8})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(stabOffset - bladeLength, -bladeWidth * 0.5);
    ctx.lineTo(stabOffset, 0);
    ctx.stroke();

    // Handle
    ctx.fillStyle = `rgba(80, 60, 40, ${opacity})`;
    ctx.fillRect(stabOffset - bladeLength - size * 0.2, -bladeWidth * 0.8, size * 0.2, bladeWidth * 1.6);

    // Crossguard
    ctx.fillStyle = `rgba(150, 130, 80, ${opacity})`;
    ctx.fillRect(stabOffset - bladeLength - size * 0.05, -bladeWidth * 1.2, size * 0.05, bladeWidth * 2.4);

    // Impact flash at full stab
    if (progress > 0.15 && progress < 0.4) {
        const flashProgress = (progress - 0.15) / 0.25;
        const flashSize = size * 0.2 * (1 - flashProgress);
        
        ctx.fillStyle = `rgba(255, 255, 200, ${opacity * (1 - flashProgress)})`;
        ctx.beginPath();
        ctx.arc(stabOffset, 0, flashSize, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

/**
 * Renders an unarmed punch/strike effect
 * Shows a fist impact with shockwave
 */
export const renderPunchStrike = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.3);
    
    // Quick punch
    const punchProgress = progress < 0.2 
        ? progress / 0.2 
        : 1 - ((progress - 0.2) / 0.8);
    const easePunch = 1 - Math.pow(1 - punchProgress, 4);
    const opacity = Math.max(0, 1 - progress * 1.3);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    const punchOffset = size * 0.5 * easePunch;

    // Impact shockwave lines
    if (progress > 0.1 && progress < 0.6) {
        const shockProgress = (progress - 0.1) / 0.5;
        const lineCount = 8;
        
        for (let i = 0; i < lineCount; i++) {
            const angle = (i / lineCount) * Math.PI * 2;
            const lineLength = size * 0.4 * shockProgress;
            const lineStart = size * 0.2 + shockProgress * size * 0.1;
            
            ctx.strokeStyle = `rgba(255, 220, 150, ${opacity * (1 - shockProgress) * 0.7})`;
            ctx.lineWidth = 2 * (1 - shockProgress);
            ctx.beginPath();
            ctx.moveTo(punchOffset + Math.cos(angle) * lineStart, Math.sin(angle) * lineStart);
            ctx.lineTo(punchOffset + Math.cos(angle) * (lineStart + lineLength), Math.sin(angle) * (lineStart + lineLength));
            ctx.stroke();
        }
    }

    // Fist shape
    ctx.shadowColor = '#ffaa66';
    ctx.shadowBlur = 12 * opacity * easePunch;

    // Fist (simplified)
    const fistGradient = ctx.createRadialGradient(punchOffset, 0, 0, punchOffset, 0, size * 0.4);
    fistGradient.addColorStop(0, `rgba(255, 220, 180, ${opacity})`);
    fistGradient.addColorStop(0.6, `rgba(220, 180, 140, ${opacity})`);
    fistGradient.addColorStop(1, `rgba(180, 140, 100, ${opacity * 0.5})`);

    ctx.fillStyle = fistGradient;
    ctx.beginPath();
    ctx.ellipse(punchOffset, 0, size * 0.25, size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Knuckle highlights
    ctx.fillStyle = `rgba(255, 240, 220, ${opacity * 0.6})`;
    for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(punchOffset + size * 0.15, i * size * 0.12, size * 0.06, 0, Math.PI * 2);
        ctx.fill();
    }

    // Impact star burst at contact
    if (progress > 0.1 && progress < 0.35) {
        const starProgress = (progress - 0.1) / 0.25;
        const starSize = size * 0.5 * (1 - starProgress * 0.5);
        const starOpacity = opacity * (1 - starProgress);
        
        ctx.strokeStyle = `rgba(255, 255, 200, ${starOpacity})`;
        ctx.lineWidth = 3 * (1 - starProgress);
        
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
            ctx.beginPath();
            ctx.moveTo(punchOffset, 0);
            ctx.lineTo(punchOffset + Math.cos(angle) * starSize, Math.sin(angle) * starSize);
            ctx.stroke();
        }
    }

    ctx.restore();
};

/**
 * Renders a tail sweep/slam effect (for monsters)
 * Shows a wide sweeping motion with ground impact
 */
export const renderTailSweep = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const size = (params.size || gridSize * 0.7);
    
    // Wide sweeping arc
    const sweepProgress = Math.min(1, progress * 1.3);
    const easeSweep = 1 - Math.pow(1 - sweepProgress, 2);
    const opacity = Math.max(0, 1 - progress * 1.1);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    const sweepAngle = Math.PI * 1.2 * easeSweep - Math.PI * 0.6;

    // Sweep trail (wide arc)
    if (progress < 0.7) {
        const trailGradient = ctx.createLinearGradient(
            -size * 0.8, -size * 0.5,
            size * 0.8, size * 0.5
        );
        trailGradient.addColorStop(0, `rgba(80, 120, 60, 0)`);
        trailGradient.addColorStop(0.5, `rgba(80, 120, 60, ${opacity * 0.4})`);
        trailGradient.addColorStop(1, `rgba(80, 120, 60, 0)`);
        
        ctx.strokeStyle = trailGradient;
        ctx.lineWidth = 12 * (1 - progress);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.6, -Math.PI * 0.6, sweepAngle);
        ctx.stroke();
    }

    // Tail segment position
    const tailX = Math.cos(sweepAngle) * size * 0.5;
    const tailY = Math.sin(sweepAngle) * size * 0.5;

    // Tail shape (tapered)
    ctx.save();
    ctx.translate(tailX, tailY);
    ctx.rotate(sweepAngle);

    const tailGradient = ctx.createLinearGradient(-size * 0.4, 0, size * 0.2, 0);
    tailGradient.addColorStop(0, `rgba(60, 100, 50, ${opacity})`);
    tailGradient.addColorStop(0.7, `rgba(80, 120, 60, ${opacity})`);
    tailGradient.addColorStop(1, `rgba(100, 140, 80, ${opacity})`);

    ctx.fillStyle = tailGradient;
    ctx.beginPath();
    ctx.moveTo(-size * 0.4, -size * 0.12);
    ctx.quadraticCurveTo(0, -size * 0.08, size * 0.2, 0);
    ctx.quadraticCurveTo(0, size * 0.08, -size * 0.4, size * 0.12);
    ctx.closePath();
    ctx.fill();

    // Scales/texture
    ctx.strokeStyle = `rgba(40, 80, 30, ${opacity * 0.5})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
        const scaleX = -size * 0.35 + i * size * 0.12;
        ctx.beginPath();
        ctx.arc(scaleX, 0, size * 0.04, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
    }

    ctx.restore();

    // Ground dust at sweep end
    if (progress > 0.5 && progress < 0.95) {
        const dustProgress = (progress - 0.5) / 0.45;
        const dustCount = 6;
        
        for (let i = 0; i < dustCount; i++) {
            const dustAngle = sweepAngle - Math.PI * 0.2 + (i / dustCount) * Math.PI * 0.4;
            const dustDist = size * 0.6 + dustProgress * size * 0.3;
            const dustX = Math.cos(dustAngle) * dustDist;
            const dustY = Math.sin(dustAngle) * dustDist;
            const dustSize = (4 - dustProgress * 3) * (0.6 + Math.random() * 0.4);
            
            ctx.fillStyle = `rgba(140, 130, 100, ${opacity * (1 - dustProgress) * 0.7})`;
            ctx.beginPath();
            ctx.arc(dustX, dustY, Math.max(0, dustSize), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

/**
 * Renders a tentacle slam effect (for aberrations, octopi, etc.)
 * Shows a whipping tentacle strike
 */
export const renderTentacleSlam = (ctx, params, progress, gridSize, offsetX, offsetY) => {
    if (progress > 1) return;

    const x = params.x * gridSize + offsetX + gridSize / 2;
    const y = params.y * gridSize + offsetY + gridSize / 2;
    const length = (params.length || gridSize * 0.6);
    
    // Whipping motion
    const whipProgress = Math.min(1, progress * 1.4);
    const easeWhip = 1 - Math.pow(1 - whipProgress, 3);
    const opacity = Math.max(0, 1 - progress * 1.2);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(params.direction || 0);

    // Tentacle curve (bezier)
    const waveOffset = Math.sin(progress * Math.PI * 4) * length * 0.15 * (1 - progress);
    const endX = length * 0.8 * easeWhip;
    const endY = waveOffset;
    
    // Control points for curvy tentacle
    const cp1x = length * 0.3;
    const cp1y = -length * 0.2 + waveOffset * 0.5;
    const cp2x = length * 0.6;
    const cp2y = length * 0.1 + waveOffset;

    // Tentacle shadow/glow
    ctx.shadowColor = '#660066';
    ctx.shadowBlur = 8 * opacity;

    // Main tentacle body (gradient for slimy look)
    const tentacleGradient = ctx.createLinearGradient(0, -length * 0.1, 0, length * 0.1);
    tentacleGradient.addColorStop(0, `rgba(80, 40, 80, ${opacity})`);
    tentacleGradient.addColorStop(0.5, `rgba(120, 60, 100, ${opacity})`);
    tentacleGradient.addColorStop(1, `rgba(80, 40, 80, ${opacity})`);

    ctx.strokeStyle = tentacleGradient;
    ctx.lineWidth = 10 * (1 - progress * 0.3);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-length * 0.2, 0);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.stroke();

    // Suckers along tentacle
    const suckerCount = 5;
    for (let i = 0; i < suckerCount; i++) {
        const t = (i + 1) / (suckerCount + 1);
        // Approximate position along bezier
        const suckerX = -length * 0.2 + t * (endX + length * 0.2);
        const suckerY = waveOffset * t * Math.sin(t * Math.PI);
        const suckerSize = 3 * (1 - t * 0.3) * (1 - progress * 0.5);
        
        ctx.fillStyle = `rgba(150, 100, 130, ${opacity * 0.7})`;
        ctx.beginPath();
        ctx.arc(suckerX, suckerY + 6, suckerSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // Tip highlight
    ctx.fillStyle = `rgba(160, 100, 140, ${opacity})`;
    ctx.beginPath();
    ctx.arc(endX, endY, 4 * (1 - progress * 0.5), 0, Math.PI * 2);
    ctx.fill();

    // Slime droplets
    if (progress > 0.3 && progress < 0.8) {
        const slimeProgress = (progress - 0.3) / 0.5;
        for (let i = 0; i < 3; i++) {
            const dropX = endX - i * length * 0.1;
            const dropY = endY + slimeProgress * length * 0.3 * (1 + i * 0.3);
            const dropSize = 2 * (1 - slimeProgress);
            
            ctx.fillStyle = `rgba(100, 150, 100, ${opacity * (1 - slimeProgress) * 0.6})`;
            ctx.beginPath();
            ctx.arc(dropX, dropY, Math.max(0, dropSize), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};
