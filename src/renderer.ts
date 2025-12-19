import { 
  ball, 
  camera, 
  ground,
  blockPiles,
  backgroundBlockPiles,
  farBackgroundBlockPiles,
  starfieldStars,
  gameState,
  keys,
  respawnFadeAlpha,
  respawnsRemaining,
  respawnIcons,
  enemies,
  explosions
} from './state';
import {
  blockSize,
  blockBaseColor,
  backgroundBlockBaseColor,
  farBackgroundBlockBaseColor,
  backgroundParallaxSpeed,
  farBackgroundParallaxSpeed,
  starfieldParallaxSpeed
} from './constants';
import type { Enemy, Explosion } from './types';

// Helper functions for color manipulation
export function lightenColor(color: string, amount: number): string {
  const num = parseInt(color.replace('#', ''), 16);
  const r = Math.min(255, ((num >> 16) & 0xFF) + Math.floor(255 * amount));
  const g = Math.min(255, ((num >> 8) & 0xFF) + Math.floor(255 * amount));
  const b = Math.min(255, (num & 0xFF) + Math.floor(255 * amount));
  return `rgb(${r}, ${g}, ${b})`;
}

export function darkenColor(color: string, amount: number): string {
  const num = parseInt(color.replace('#', ''), 16);
  const r = Math.max(0, ((num >> 16) & 0xFF) - Math.floor(255 * amount));
  const g = Math.max(0, ((num >> 8) & 0xFF) - Math.floor(255 * amount));
  const b = Math.max(0, (num & 0xFF) - Math.floor(255 * amount));
  return `rgb(${r}, ${g}, ${b})`;
}

// Draw respawn icon in world space (for collectibles)
// x and y are in world coordinates (camera transform should be applied before calling)
function drawRespawnIconWorld(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, opacity: number = 1.0, blipTime: number = 0): void {
  const radius = size / 2;
  // x and y are already in world space, camera transform is applied via ctx.translate
  const centerX = x;
  const centerY = y;
  
  // Draw blip effect first (before icon, so it appears behind/around it)
  // Blip should be fully visible regardless of icon opacity
  if (blipTime > 0 && blipTime < 1.0) {
    ctx.save();
    ctx.globalAlpha = 1.0; // Blip is always fully visible
    
    // Make blip extend much further out for visibility
    const maxRadius = radius * 4.0; // Extend 4x the icon radius for better visibility
    const numBlips = 3;
    const blipSpacing = 0.3; // Increased spacing for slower effect
    
    for (let i = 0; i < numBlips; i++) {
      const blipProgress = blipTime - (i * blipSpacing);
      
      if (blipProgress > 0 && blipProgress < 1.0) {
        // Slow down the expansion with easing
        const easedProgress = blipProgress * blipProgress; // Ease-out quadratic for slower expansion
        const ringRadius = easedProgress * maxRadius;
        const ringOpacity = Math.pow(1 - blipProgress, 2) * 0.8;
        
        if (ringRadius > radius * 0.3 && ringOpacity > 0.05) {
          ctx.strokeStyle = `rgba(100, 150, 255, ${ringOpacity})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    
    const tipOpacity = Math.pow(1 - blipTime, 2) * 0.9;
    if (tipOpacity > 0.05) {
      ctx.fillStyle = `rgba(100, 150, 255, ${tipOpacity})`;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }
  
  ctx.save();
  ctx.globalAlpha = opacity;
  
  // Main blue gradient (3D sphere effect)
  const mainGradient = ctx.createRadialGradient(
    centerX - radius * 0.3,
    centerY - radius * 0.3,
    radius * 0.2,
    centerX,
    centerY,
    radius
  );
  mainGradient.addColorStop(0, '#6BA3FF'); // Light blue highlight
  mainGradient.addColorStop(0.3, '#4A90E2'); // Medium blue
  mainGradient.addColorStop(0.7, '#357ABD'); // Darker blue
  mainGradient.addColorStop(1, '#2E6DA4'); // Dark blue shadow
  
  // Draw main circle
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = mainGradient;
  ctx.fill();
  
  // Add highlight for 3D effect
  const highlightGradient = ctx.createRadialGradient(
    centerX - radius * 0.4,
    centerY - radius * 0.4,
    0,
    centerX - radius * 0.4,
    centerY - radius * 0.4,
    radius * 0.6
  );
  highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
  highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = highlightGradient;
  ctx.fill();
  
  // Add rim/shadow for depth
  const rimGradient = ctx.createLinearGradient(
    centerX - radius, centerY,
    centerX + radius, centerY
  );
  rimGradient.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
  rimGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  rimGradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = rimGradient;
  ctx.fill();
  
  // Outer rim for definition
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();
  
  // Inner highlight rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  
  ctx.restore();
}

// Draw respawn icon in UI space (for HUD)
function drawRespawnIcon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const radius = size / 2;
  const centerX = x + radius;
  const centerY = y + radius;
  
  ctx.save();
  
  // Main blue gradient (3D sphere effect)
  const mainGradient = ctx.createRadialGradient(
    centerX - radius * 0.3,
    centerY - radius * 0.3,
    radius * 0.2,
    centerX,
    centerY,
    radius
  );
  mainGradient.addColorStop(0, '#6BA3FF'); // Light blue highlight
  mainGradient.addColorStop(0.3, '#4A90E2'); // Medium blue
  mainGradient.addColorStop(0.7, '#357ABD'); // Darker blue
  mainGradient.addColorStop(1, '#2E6DA4'); // Dark blue shadow
  
  // Draw main circle
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = mainGradient;
  ctx.fill();
  
  // Add highlight for 3D effect
  const highlightGradient = ctx.createRadialGradient(
    centerX - radius * 0.4,
    centerY - radius * 0.4,
    0,
    centerX - radius * 0.4,
    centerY - radius * 0.4,
    radius * 0.6
  );
  highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
  highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = highlightGradient;
  ctx.fill();
  
  // Add rim/shadow for depth
  const rimGradient = ctx.createLinearGradient(
    centerX - radius, centerY,
    centerX + radius, centerY
  );
  rimGradient.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
  rimGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  rimGradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = rimGradient;
  ctx.fill();
  
  // Outer rim for definition
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();
  
  // Inner highlight rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  
  ctx.restore();
}

export function draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, deltaTime: number): void {
  // Clear canvas
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  ctx.imageSmoothingEnabled = false;
  
  // Draw starfield
  ctx.save();
  const starfieldOffset = Math.round(-camera.x * starfieldParallaxSpeed);
  ctx.translate(starfieldOffset, 0);
  
  ctx.fillStyle = '#ffffff';
  for (let star of starfieldStars) {
    const starX = Math.round(star.x);
    const starY = Math.round(star.y);
    const screenX = starfieldOffset + starX;
    
    if (screenX >= -10 && screenX <= canvas.width + 10 && 
        starY >= -10 && starY <= canvas.height + 10) {
      // Apply twinkle effect if this star twinkles
      let currentSize = star.size;
      let currentAlpha = star.brightness;
      
      if (star.twinklePhase !== undefined) {
        // Use sine wave to create smooth grow-and-shrink effect
        // Phase goes from 0 to 1, so multiply by 2π for full cycle
        const twinkleValue = Math.sin(star.twinklePhase * Math.PI * 2);
        
        // Size varies from 1.0x (normal) to 1.75x (much larger for visibility)
        // Use absolute value to make it pulse outward (always grows, never shrinks below base)
        const sizeMultiplier = 1.0 + Math.abs(twinkleValue) * 0.75; // Grow up to 75% larger
        currentSize = star.size * sizeMultiplier;
        
        // Opacity fades from 0 to 1 (full brightness) based on sine wave
        // Map sine wave (-1 to 1) to opacity (0 to 1)
        const opacityMultiplier = (twinkleValue + 1) / 2; // Maps -1..1 to 0..1
        currentAlpha = star.brightness * opacityMultiplier;
      }
      
      ctx.globalAlpha = currentAlpha;
      ctx.beginPath();
      ctx.arc(starX, starY, currentSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1.0;
  ctx.restore();
  
  // Draw far background blocks
  ctx.save();
  const farParallaxOffset = Math.round(-camera.x * farBackgroundParallaxSpeed);
  ctx.translate(farParallaxOffset, 0);
  
  for (let pile of farBackgroundBlockPiles) {
    for (let block of pile.blocks) {
      const screenX = Math.round(farParallaxOffset + block.x);
      const screenY = Math.round(block.y);
      
      ctx.fillStyle = farBackgroundBlockBaseColor;
      ctx.fillRect(screenX, screenY, blockSize, blockSize);
      
      ctx.fillStyle = lightenColor(farBackgroundBlockBaseColor, 0.08);
      ctx.beginPath();
      ctx.moveTo(screenX, screenY);
      ctx.lineTo(screenX + blockSize, screenY);
      ctx.lineTo(screenX + blockSize - 1, screenY + 1);
      ctx.lineTo(screenX + 1, screenY + 1);
      ctx.closePath();
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(screenX, screenY);
      ctx.lineTo(screenX + 1, screenY + 1);
      ctx.lineTo(screenX + 1, screenY + blockSize - 1);
      ctx.lineTo(screenX, screenY + blockSize);
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = darkenColor(farBackgroundBlockBaseColor, 0.08);
      ctx.beginPath();
      ctx.moveTo(screenX + 1, screenY + blockSize - 1);
      ctx.lineTo(screenX + blockSize - 1, screenY + blockSize - 1);
      ctx.lineTo(screenX + blockSize, screenY + blockSize);
      ctx.lineTo(screenX, screenY + blockSize);
      ctx.closePath();
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(screenX + blockSize - 1, screenY + 1);
      ctx.lineTo(screenX + blockSize, screenY);
      ctx.lineTo(screenX + blockSize, screenY + blockSize);
      ctx.lineTo(screenX + blockSize - 1, screenY + blockSize - 1);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  
  // Draw background blocks
  ctx.save();
  const parallaxOffset = Math.round(-camera.x * backgroundParallaxSpeed);
  ctx.translate(parallaxOffset, 0);
  
  for (let pile of backgroundBlockPiles) {
    for (let block of pile.blocks) {
      const screenX = Math.round(parallaxOffset + block.x);
      const screenY = Math.round(block.y);
      
      ctx.fillStyle = backgroundBlockBaseColor;
      ctx.fillRect(screenX, screenY, blockSize, blockSize);
      
      ctx.fillStyle = lightenColor(backgroundBlockBaseColor, 0.1);
      ctx.beginPath();
      ctx.moveTo(screenX, screenY);
      ctx.lineTo(screenX + blockSize, screenY);
      ctx.lineTo(screenX + blockSize - 1, screenY + 1);
      ctx.lineTo(screenX + 1, screenY + 1);
      ctx.closePath();
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(screenX, screenY);
      ctx.lineTo(screenX + 1, screenY + 1);
      ctx.lineTo(screenX + 1, screenY + blockSize - 1);
      ctx.lineTo(screenX, screenY + blockSize);
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = darkenColor(backgroundBlockBaseColor, 0.1);
      ctx.beginPath();
      ctx.moveTo(screenX + 1, screenY + blockSize - 1);
      ctx.lineTo(screenX + blockSize - 1, screenY + blockSize - 1);
      ctx.lineTo(screenX + blockSize, screenY + blockSize);
      ctx.lineTo(screenX, screenY + blockSize);
      ctx.closePath();
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(screenX + blockSize - 1, screenY + 1);
      ctx.lineTo(screenX + blockSize, screenY);
      ctx.lineTo(screenX + blockSize, screenY + blockSize);
      ctx.lineTo(screenX + blockSize - 1, screenY + blockSize - 1);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  
  // Draw foreground blocks
  ctx.save();
  const cameraOffset = Math.round(-camera.x);
  ctx.translate(cameraOffset, 0);
  
  for (let pile of blockPiles) {
    for (let block of pile.blocks) {
      const blockX = Math.round(block.x);
      const blockY = Math.round(block.y);
      
      // Base fill with depth gradient
      const blockGradient = ctx.createLinearGradient(
        blockX, blockY,
        blockX + blockSize, blockY + blockSize
      );
      blockGradient.addColorStop(0, lightenColor(blockBaseColor, 0.08)); // Lighter top-left
      blockGradient.addColorStop(0.5, blockBaseColor); // Base color in center
      blockGradient.addColorStop(1, darkenColor(blockBaseColor, 0.08)); // Darker bottom-right
      
      ctx.fillStyle = blockGradient;
      ctx.fillRect(blockX, blockY, blockSize, blockSize);
      
      ctx.fillStyle = lightenColor(blockBaseColor, 0.15);
      ctx.beginPath();
      ctx.moveTo(blockX, blockY);
      ctx.lineTo(blockX + blockSize, blockY);
      ctx.lineTo(blockX + blockSize - 2, blockY + 2);
      ctx.lineTo(blockX + 2, blockY + 2);
      ctx.closePath();
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(blockX, blockY);
      ctx.lineTo(blockX + 2, blockY + 2);
      ctx.lineTo(blockX + 2, blockY + blockSize - 2);
      ctx.lineTo(blockX, blockY + blockSize);
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = darkenColor(blockBaseColor, 0.15);
      ctx.beginPath();
      ctx.moveTo(blockX + 2, blockY + blockSize - 2);
      ctx.lineTo(blockX + blockSize - 2, blockY + blockSize - 2);
      ctx.lineTo(blockX + blockSize, blockY + blockSize);
      ctx.lineTo(blockX, blockY + blockSize);
      ctx.closePath();
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(blockX + blockSize - 2, blockY + 2);
      ctx.lineTo(blockX + blockSize, blockY);
      ctx.lineTo(blockX + blockSize, blockY + blockSize);
      ctx.lineTo(blockX + blockSize - 2, blockY + blockSize - 2);
      ctx.closePath();
      ctx.fill();
      
      const highlightGradient = ctx.createLinearGradient(
        blockX, blockY,
        blockX + blockSize, blockY + blockSize
      );
      highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
      highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = highlightGradient;
      ctx.fillRect(blockX + 2, blockY + 2, blockSize - 4, blockSize - 4);
    }
  }
  
  // Draw ground
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(camera.x - 1000, ground.y, canvas.width + 2000, ground.height);
  
  // Draw respawn icons (in world space, camera transform already applied)
  for (const icon of respawnIcons) {
    if (!icon.collected) {
      // Camera transform is already applied via ctx.translate(cameraOffset, 0)
      // So we draw at world coordinates and the transform handles screen positioning
      const worldX = icon.x;
      const worldY = icon.y;
      const screenX = worldX - camera.x;
      
      // Only draw if on screen (check both x and y)
      if (screenX >= -50 && screenX <= canvas.width + 50 && 
          worldY >= -50 && worldY <= canvas.height + 50) {
        // Draw with a slight floating animation
        const floatOffset = Math.sin(Date.now() / 500 + icon.x * 0.01) * 3;
        
        // Pulsating effect: both size and opacity
        const pulseSpeed = 200; // milliseconds per pulse cycle (very fast pulse)
        const pulsePhase = (Date.now() / pulseSpeed + icon.x * 0.01) % (Math.PI * 2);
        const pulseValue = 0.5 + 0.5 * Math.sin(pulsePhase);
        
        // Pulsating opacity: oscillates between 0.2 (20% opacity, 80% transparent) and 1.0 (100% opacity)
        const minOpacity = 0.2;
        const maxOpacity = 1.0;
        const opacity = minOpacity + (maxOpacity - minOpacity) * pulseValue;
        
        // Pulsating size: oscillates between 18 and 22 pixels (base is 20, smaller)
        const baseSize = 20;
        const sizeVariation = 2;
        const size = baseSize + sizeVariation * pulseValue;
        
        // Blip effect when reaching 100% opacity
        // Trigger blip animation when opacity is near peak (pulseValue near 1.0)
        // Use a slower, separate timer for the blip effect
        let blipTime = 0;
        if (opacity >= 0.9) {
          // Calculate blip time based on how close to peak opacity
          // Use a slower progression for the blip animation
          const normalizedPulse = (opacity - minOpacity) / (maxOpacity - minOpacity); // 0 to 1.0
          // Trigger blip in the upper range (0.9 to 1.0 opacity = 0.875 to 1.0 normalized)
          const blipStartNormalized = 0.875; // When normalized pulse reaches this
          if (normalizedPulse >= blipStartNormalized) {
            // Map from blipStartNormalized to 1.0 -> blipTime 0 to 1.0
            // Apply a slower easing function to make blip animate more slowly
            const rawBlipTime = (normalizedPulse - blipStartNormalized) / (1.0 - blipStartNormalized);
            // Use easing to slow down the blip (ease-in-out cubic)
            blipTime = rawBlipTime < 0.5 
              ? 2 * rawBlipTime * rawBlipTime * rawBlipTime
              : 1 - Math.pow(-2 * rawBlipTime + 2, 3) / 2;
            blipTime = Math.min(1.0, Math.max(0, blipTime));
          }
        }
        
        // Draw at world coordinates (camera transform will position it correctly)
        drawRespawnIconWorld(ctx, worldX, worldY + floatOffset, size, opacity, blipTime);
      }
    }
  }
  
  ctx.restore();
  
  // Draw enemies
  if (gameState === 'playing' || gameState === 'respawning') {
    for (const enemy of enemies) {
      const screenX = enemy.x - camera.x;
      
      // Only draw if on screen or just off-screen (for enemies flying in)
      if (screenX >= -100 && screenX <= canvas.width + 100 && 
          enemy.y >= -100 && enemy.y <= canvas.height + 100) {
        drawEnemy(ctx, canvas, enemy);
      }
    }
  }
  
  // Draw explosions (always render, even during game over/falling)
  for (const explosion of explosions) {
    const screenX = explosion.x - camera.x;
    
    // Only draw if on screen
    if (screenX >= -100 && screenX <= canvas.width + 100 && 
        explosion.y >= -100 && explosion.y <= canvas.height + 100) {
      drawExplosion(ctx, canvas, explosion);
    }
  }
  
  // Draw ball
  if (gameState === 'playing' || gameState === 'respawning') {
    drawBall(ctx, canvas, deltaTime);
  }
  
  // Draw respawn fade-in overlay
  if (gameState === 'respawning' && respawnFadeAlpha > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${respawnFadeAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  
  // Draw game over overlay
  if (gameState === 'gameOver') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.font = 'bold 64px "Ubuntu Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 80);
    
    ctx.font = '32px "Ubuntu Mono", monospace';
    const scoreText = `Score: ${ball.score.toLocaleString()}`;
    ctx.fillText(scoreText, canvas.width / 2, canvas.height / 2);
    
    ctx.font = '24px "Ubuntu Mono", monospace';
    ctx.fillStyle = '#cccccc';
    ctx.fillText('Press Space to Restart', canvas.width / 2, canvas.height / 2 + 60);
    ctx.restore();
  }
  
  // Draw score in top-left corner (screen space) - always render, even during game over
  ctx.save();
  // Reset all transforms and state
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1.0;
  ctx.imageSmoothingEnabled = true;
  
  const scoreText = `Score: ${ball.score.toLocaleString()}`;
  // Use system font fallback in case Ubuntu Mono isn't loaded
  ctx.font = 'bold 18px "Ubuntu Mono", "Courier New", Courier, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  
  const x = 20;
  const y = 20;
  
  // Draw text with black outline for contrast
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.strokeText(scoreText, x, y);
  
  // Draw white text on top
  ctx.fillStyle = '#ffffff';
  ctx.fillText(scoreText, x, y);
  
  ctx.restore();
  
  // Draw respawn count in top center (screen space) - only show during playing/respawning
  if (gameState === 'playing' || gameState === 'respawning') {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1.0;
    ctx.imageSmoothingEnabled = true;
    
    const respawnText = `Respawns: ${respawnsRemaining}`;
    ctx.font = 'bold 18px "Ubuntu Mono", "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    
    const centerX = canvas.width / 2;
    const centerY = 20;
    
    // Measure text width to position icon before it
    const textMetrics = ctx.measureText(respawnText);
    const textWidth = textMetrics.width;
    const iconSize = 16;
    const iconX = centerX - textWidth / 2 - iconSize - 8; // 8px spacing between icon and text
    const iconY = centerY + 1; // Slight vertical offset to align with text
    
    // Draw blue 3D circle icon before text
    drawRespawnIcon(ctx, iconX, iconY, iconSize);
    
    // Draw text with black outline for contrast
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeText(respawnText, centerX, centerY);
    
    // Draw white text on top
    ctx.fillStyle = '#ffffff';
    ctx.fillText(respawnText, centerX, centerY);
    
    ctx.restore();
  }
  
  // Draw instructions in top-right corner (fade out after player moves and jumps)
  if (ball.instructionFadeAlpha > 0) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = ball.instructionFadeAlpha;
    ctx.imageSmoothingEnabled = true;
    
    const instructionText = 'Use arrows and space key to play';
    ctx.font = '12px "Ubuntu Mono", "Courier New", Courier, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    
    // Draw text with black outline for contrast
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeText(instructionText, canvas.width - 20, 20);
    ctx.fillText(instructionText, canvas.width - 20, 20);
    
    ctx.restore();
  }
}

function drawKeyboardControls(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1.0;
  ctx.imageSmoothingEnabled = true;
  
  const keySize = 24;
  const keySpacing = 8;
  const padding = 20;
  const startY = padding;
  
  // Check which keys are pressed
  const leftPressed = !!(keys['ArrowLeft'] || keys['a'] || keys['A']);
  const rightPressed = !!(keys['ArrowRight'] || keys['d'] || keys['D']);
  const spacePressed = !!(keys[' '] || keys['ArrowUp'] || keys['w'] || keys['W']);
  
  // Calculate positions - all in one row, right-aligned
  // Order: left arrow, right arrow, space
  const spaceBarWidth = keySize * 2;
  const totalWidth = keySize + keySpacing + keySize + keySpacing + spaceBarWidth;
  const startX = canvas.width - padding - totalWidth;
  
  // Draw left arrow key
  drawArrowKey(ctx, startX, startY, keySize, 'left', leftPressed);
  
  // Draw right arrow key
  const rightKeyX = startX + keySize + keySpacing;
  drawArrowKey(ctx, rightKeyX, startY, keySize, 'right', rightPressed);
  
  // Draw space bar
  const spaceBarX = rightKeyX + keySize + keySpacing;
  drawSpaceBar(ctx, spaceBarX, startY, spaceBarWidth, keySize, spacePressed);
  
  ctx.restore();
}

function drawArrowKey(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, direction: 'left' | 'right', pressed: boolean): void {
  // Key border only (no fill) - thin white border
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, size, size);
  
  // Draw arrow
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  
  const centerX = x + size / 2;
  const centerY = y + size / 2;
  const arrowSize = size * 0.35;
  
  ctx.beginPath();
  if (direction === 'left') {
    // Left arrow: <
    ctx.moveTo(centerX + arrowSize / 2, centerY);
    ctx.lineTo(centerX - arrowSize / 2, centerY - arrowSize / 2);
    ctx.lineTo(centerX - arrowSize / 2, centerY + arrowSize / 2);
    ctx.closePath();
  } else {
    // Right arrow: >
    ctx.moveTo(centerX - arrowSize / 2, centerY);
    ctx.lineTo(centerX + arrowSize / 2, centerY - arrowSize / 2);
    ctx.lineTo(centerX + arrowSize / 2, centerY + arrowSize / 2);
    ctx.closePath();
  }
  ctx.fill();
}

function drawSpaceBar(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, pressed: boolean): void {
  // Space bar border only (no fill) - thin white border
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, width, height);
  
  // Draw "SPACE" text
  ctx.fillStyle = '#ffffff';
  ctx.font = '8px "Ubuntu Mono", "Courier New", Courier, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPACE', x + width / 2, y + height / 2);
}

function drawEnemy(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, enemy: Enemy): void {
  ctx.save();
  ctx.translate(enemy.x - camera.x, enemy.y);
  
  // Enemy body - more pronounced 3D effect
  const baseColor = '#808080';
  
  // Enhanced 3D gradient with stronger contrast
  const enemyGradient = ctx.createRadialGradient(
    -enemy.radius * 0.3,
    -enemy.radius * 0.3,
    enemy.radius * 0.1,
    0,
    0,
    enemy.radius
  );
  
  enemyGradient.addColorStop(0, '#A0A0A0'); // Brighter highlight
  enemyGradient.addColorStop(0.3, '#909090');
  enemyGradient.addColorStop(0.6, '#808080'); // Main color
  enemyGradient.addColorStop(0.8, '#707070');
  enemyGradient.addColorStop(1, '#606060'); // Darker at bottom-right
  
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
  ctx.fillStyle = enemyGradient;
  ctx.fill();
  
  // Stronger back shadow for depth
  const backShadeGradient = ctx.createRadialGradient(
    enemy.radius * 0.4,
    enemy.radius * 0.4,
    0,
    enemy.radius * 0.4,
    enemy.radius * 0.4,
    enemy.radius * 0.85
  );
  backShadeGradient.addColorStop(0, 'rgba(0, 0, 0, 0.25)');
  backShadeGradient.addColorStop(0.6, 'rgba(0, 0, 0, 0.1)');
  backShadeGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
  ctx.fillStyle = backShadeGradient;
  ctx.fill();
  
  // Enhanced highlight for more 3D effect
  const highlightGradient = ctx.createRadialGradient(
    -enemy.radius * 0.35,
    -enemy.radius * 0.35,
    0,
    -enemy.radius * 0.35,
    -enemy.radius * 0.35,
    enemy.radius * 0.6
  );
  highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  highlightGradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.1)');
  highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius * 0.75, 0, Math.PI * 2);
  ctx.fillStyle = highlightGradient;
  ctx.fill();
  
  // Rim gradient for edge definition
  const rimGradient = ctx.createLinearGradient(-enemy.radius, 0, enemy.radius, 0);
  rimGradient.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
  rimGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  rimGradient.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
  
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
  ctx.fillStyle = rimGradient;
  ctx.fill();
  
  // Outer stroke
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
  ctx.stroke();
  
  // Center circle - changes color based on state
  const centerCircleRadius = enemy.radius * 0.4;
  let isCenterRed = false;
  
  if (enemy.state === 'alert') {
    // Blink red when alert
    const isBlinking = Math.floor(enemy.blinkTimer) % 2 === 0;
    isCenterRed = isBlinking;
  } else if (enemy.state === 'attacking') {
    // Solid red when attacking
    isCenterRed = true;
  }
  
  // Draw center circle
  const centerGradient = ctx.createRadialGradient(
    0, 0, 0,
    0, 0, centerCircleRadius
  );
  
  if (isCenterRed) {
    // Red gradient
    centerGradient.addColorStop(0, '#FF6666');
    centerGradient.addColorStop(0.5, '#FF3333');
    centerGradient.addColorStop(1, '#CC0000');
  } else {
    // Dark grey gradient
    centerGradient.addColorStop(0, '#505050');
    centerGradient.addColorStop(0.5, '#404040');
    centerGradient.addColorStop(1, '#303030');
  }
  
  ctx.beginPath();
  ctx.arc(0, 0, centerCircleRadius, 0, Math.PI * 2);
  ctx.fillStyle = centerGradient;
  ctx.fill();
  
  // Center circle stroke
  ctx.strokeStyle = isCenterRed ? 'rgba(255, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, centerCircleRadius, 0, Math.PI * 2);
  ctx.stroke();
  
  // Three antennas that slowly spin (always grey, no color changes)
  // Character's antenna: length = ball.radius * 0.5, ball radius = 20, so antenna length = 10
  // Enemy antennas should be slightly larger, so we'll use enemy.radius * 0.6 (enemy radius = 12, so ~7.2)
  // But to make them "slightly larger than character", let's use a multiplier based on character's antenna
  const characterAntennaLength = 20 * 0.5; // Character's antenna length
  const antennaLength = characterAntennaLength * 1.2; // 20% larger than character's
  const antennaBallRadius = enemy.radius * 0.18; // Slightly larger than character's antenna ball
  
  // Draw three antennas evenly spaced around the enemy, rotated by antennaRotation
  for (let i = 0; i < 3; i++) {
    const angle = (Math.PI * 2 * i) / 3 + enemy.antennaRotation;
    const antennaTopX = Math.cos(angle) * enemy.radius;
    const antennaTopY = Math.sin(angle) * enemy.radius;
    const antennaEndX = Math.cos(angle) * (enemy.radius + antennaLength);
    const antennaEndY = Math.sin(angle) * (enemy.radius + antennaLength);
    
    // Antenna line (always grey)
    ctx.strokeStyle = '#A0A0A0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(antennaTopX, antennaTopY);
    ctx.lineTo(antennaEndX, antennaEndY);
    ctx.stroke();
    
    // Antenna ball at the end (always grey)
    const antennaBallGradient = ctx.createRadialGradient(
      antennaEndX, antennaEndY, 0,
      antennaEndX, antennaEndY, antennaBallRadius
    );
    antennaBallGradient.addColorStop(0, '#E0E0E0');
    antennaBallGradient.addColorStop(0.5, '#B0B0B0');
    antennaBallGradient.addColorStop(1, '#808080');
    
    ctx.beginPath();
    ctx.arc(antennaEndX, antennaEndY, antennaBallRadius, 0, Math.PI * 2);
    ctx.fillStyle = antennaBallGradient;
    ctx.fill();
    
    ctx.strokeStyle = '#707070';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  
  ctx.restore();
}

function drawExplosion(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, explosion: Explosion): void {
  ctx.save();
  ctx.translate(explosion.x - camera.x, explosion.y);
  
  // Draw particles with more detail and realism
  for (const particle of explosion.particles) {
    const particleLife = particle.life / particle.maxLife;
    const particleAlpha = Math.max(0, particleLife);
    
    if (particleAlpha <= 0) continue;
    
    ctx.globalAlpha = particleAlpha;
    
    // Calculate particle size (shrinks as it fades)
    const currentSize = particle.size * (0.3 + 0.7 * particleLife); // Shrinks more as it fades
    
    // Determine particle color with variation
    let particleColor: string;
    if (particle.color === 'white') {
      // White particles with slight yellow tint
      const brightness = 200 + Math.floor(particleLife * 55);
      particleColor = `rgba(${brightness}, ${brightness}, ${brightness}, ${particleAlpha})`;
    } else {
      // Orange particles with color variation (orange to red-orange)
      const red = 255;
      const green = 120 + Math.floor(particleLife * 80); // Fades from orange to red
      const blue = Math.floor(particleLife * 30);
      particleColor = `rgba(${red}, ${green}, ${blue}, ${particleAlpha})`;
    }
    
    // Draw particle with slight glow effect for larger particles
    if (currentSize > 1.5) {
      // Add glow for larger particles
      const glowGradient = ctx.createRadialGradient(
        particle.x, particle.y, 0,
        particle.x, particle.y, currentSize * 1.5
      );
      
      // Extract RGB values from particleColor for glow
      const rgbMatch = particleColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (rgbMatch) {
        const r = rgbMatch[1];
        const g = rgbMatch[2];
        const b = rgbMatch[3];
        glowGradient.addColorStop(0, particleColor);
        glowGradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${particleAlpha * 0.5})`);
        glowGradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      } else {
        glowGradient.addColorStop(0, particleColor);
        glowGradient.addColorStop(1, particleColor.replace(/[\d\.]+\)$/, '0)'));
      }
      
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, currentSize * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Draw main particle
    ctx.fillStyle = particleColor;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, currentSize, 0, Math.PI * 2);
    ctx.fill();
    
    // Add small highlight to larger particles for more detail
    if (currentSize > 1) {
      ctx.globalAlpha = particleAlpha * 0.3;
      ctx.fillStyle = `rgba(255, 255, 255, ${particleAlpha * 0.3})`;
      ctx.beginPath();
      ctx.arc(particle.x - currentSize * 0.3, particle.y - currentSize * 0.3, currentSize * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = particleAlpha; // Reset alpha
    }
  }
  
  ctx.globalAlpha = 1.0;
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, deltaTime: number): void {
  ctx.save();
  ctx.translate(ball.x - camera.x, ball.y);
  
  const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  const isMoving = speed > 0.5;
  
  const targetEyeAngle = isMoving ? Math.atan2(ball.vy, ball.vx) : 0;
  const smoothingFactor = 0.15;
  ball.eyeAngle += (targetEyeAngle - ball.eyeAngle) * smoothingFactor * deltaTime;
  
  ctx.save();
  
  // Enhanced 3D gradient - lighter colors, highlight moved up and to the right
  const ballGradient = ctx.createRadialGradient(
    ball.radius * 0.2,  // Moved to the right (was -0.4)
    -ball.radius * 0.5, // Moved up (was -0.4)
    ball.radius * 0.1,
    0, 
    0, 
    ball.radius
  );
  
  ballGradient.addColorStop(0, '#FFFFFF'); // Bright highlight
  ballGradient.addColorStop(0.3, '#F5F5F5'); // Lighter - extended further
  ballGradient.addColorStop(0.5, '#E8E8E8'); // Lighter - extended further
  ballGradient.addColorStop(0.8, '#D0D0D0'); // Lighter - extended further
  ballGradient.addColorStop(1, '#B8B8B8'); // Lighter at bottom-left (was #A0A0A0)
  
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = ballGradient;
  ctx.fill();
  
  ctx.restore();
  
  ctx.save();
  
  // Stronger back shadow for more depth
  const backShadeGradient = ctx.createRadialGradient(
    ball.radius * 0.5, 
    ball.radius * 0.5, 
    0,
    ball.radius * 0.5, 
    ball.radius * 0.5, 
    ball.radius * 0.9
  );
  backShadeGradient.addColorStop(0, 'rgba(0, 0, 0, 0.3)'); // Darker shadow
  backShadeGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.15)');
  backShadeGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = backShadeGradient;
  ctx.fill();
  
  // Enhanced rim gradient for edge definition
  const rimGradient = ctx.createLinearGradient(-ball.radius, 0, ball.radius, 0);
  rimGradient.addColorStop(0, 'rgba(0, 0, 0, 0.25)'); // Darker left edge
  rimGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  rimGradient.addColorStop(1, 'rgba(255, 255, 255, 0.2)'); // Brighter right edge
  
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = rimGradient;
  ctx.fill();
  
  // Additional vertical rim for top/bottom depth
  const verticalRimGradient = ctx.createLinearGradient(0, -ball.radius, 0, ball.radius);
  verticalRimGradient.addColorStop(0, 'rgba(255, 255, 255, 0.15)'); // Bright top
  verticalRimGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  verticalRimGradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)'); // Dark bottom
  
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = verticalRimGradient;
  ctx.fill();
  
  ctx.restore();
  
  ctx.save();
  
  // Panel lines
  ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 6; i++) {
    const lineAngle = (i / 6) * Math.PI * 2;
    const startX = Math.cos(lineAngle) * ball.radius * 0.3;
    const startY = Math.sin(lineAngle) * ball.radius * 0.3;
    const endX = Math.cos(lineAngle) * ball.radius * 0.9;
    const endY = Math.sin(lineAngle) * ball.radius * 0.9;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  
  // Eye
  const eyeCenterX = Math.cos(ball.eyeAngle) * ball.radius * 0.4;
  const eyeCenterY = Math.sin(ball.eyeAngle) * ball.radius * 0.4;
  const eyeRadius = ball.radius * 0.5;
  
  const eyeInnerGradient = ctx.createRadialGradient(
    eyeCenterX, eyeCenterY, 0,
    eyeCenterX, eyeCenterY, eyeRadius
  );
  eyeInnerGradient.addColorStop(0, '#4a5a6a');
  eyeInnerGradient.addColorStop(0.7, '#5a6a7a');
  eyeInnerGradient.addColorStop(1, '#6a7a8a');
  
  ctx.beginPath();
  ctx.arc(eyeCenterX, eyeCenterY, eyeRadius, 0, Math.PI * 2);
  ctx.fillStyle = eyeInnerGradient;
  ctx.fill();
  
  const glowGradient = ctx.createRadialGradient(
    eyeCenterX, eyeCenterY, eyeRadius * 0.6,
    eyeCenterX, eyeCenterY, eyeRadius * 0.95
  );
  glowGradient.addColorStop(0, 'rgba(100, 120, 140, 0)');
  glowGradient.addColorStop(0.5, 'rgba(120, 150, 180, 0.6)');
  glowGradient.addColorStop(1, 'rgba(140, 170, 200, 0.8)');
  
  ctx.beginPath();
  ctx.arc(eyeCenterX, eyeCenterY, eyeRadius * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = glowGradient;
  ctx.fill();
  
  const pupilRadius = eyeRadius * 0.6;
  ctx.beginPath();
  ctx.arc(eyeCenterX, eyeCenterY, pupilRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#2a3a4a';
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(eyeCenterX - pupilRadius * 0.2, eyeCenterY - pupilRadius * 0.2, pupilRadius * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(150, 170, 190, 0.5)';
  ctx.fill();
  
  ctx.strokeStyle = '#909090'; // Darker border (was #B0B0B0)
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.stroke();
  
  ctx.restore();
  
  // Antenna
  const antennaLength = ball.radius * 0.5;
  const antennaTopX = 0;
  const antennaTopY = -ball.radius;
  const antennaEndY = antennaTopY - antennaLength;
  const antennaBallRadius = ball.radius * 0.15;
  
  ctx.strokeStyle = '#C0C0C0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(antennaTopX, antennaTopY);
  ctx.lineTo(antennaTopX, antennaEndY);
  ctx.stroke();
  
  const antennaBallGradient = ctx.createRadialGradient(
    antennaTopX, antennaEndY, 0,
    antennaTopX, antennaEndY, antennaBallRadius
  );
  antennaBallGradient.addColorStop(0, '#FFFFFF');
  antennaBallGradient.addColorStop(0.5, '#E0E0E0');
  antennaBallGradient.addColorStop(1, '#C0C0C0');
  
  ctx.beginPath();
  ctx.arc(antennaTopX, antennaEndY, antennaBallRadius, 0, Math.PI * 2);
  ctx.fillStyle = antennaBallGradient;
  ctx.fill();
  
  ctx.strokeStyle = '#A0A0A0';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  
  // Signal blip
  const currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  if (currentSpeed < 0.5 && ball.signalBlipTime > 0 && ball.signalBlipTime < 1.0) {
    const maxRadius = ball.radius * 1.2;
    const numBlips = 3;
    const blipSpacing = 0.25;
    
    for (let i = 0; i < numBlips; i++) {
      const blipProgress = ball.signalBlipTime - (i * blipSpacing);
      
      if (blipProgress > 0 && blipProgress < 1.0) {
        const ringRadius = blipProgress * maxRadius;
        const ringOpacity = Math.pow(1 - blipProgress, 2) * 0.7;
        
        if (ringRadius > antennaBallRadius && ringOpacity > 0.05) {
          ctx.strokeStyle = `rgba(100, 150, 255, ${ringOpacity})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(antennaTopX, antennaEndY, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    
    const tipOpacity = Math.pow(1 - ball.signalBlipTime, 2) * 0.9;
    if (tipOpacity > 0.05) {
      ctx.fillStyle = `rgba(100, 150, 255, ${tipOpacity})`;
      ctx.beginPath();
      ctx.arc(antennaTopX, antennaEndY, antennaBallRadius * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  ctx.restore();
}
