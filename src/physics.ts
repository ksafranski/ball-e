import type { Collision, ExplosionParticle } from './types';
import { 
  ball, 
  camera, 
  ground, 
  blockPiles,
  currentPlatform,
  setCurrentPlatform,
  gameState,
  setGameState,
  setGameOverTriggered,
  gameOverTriggered,
  keys,
  setCheckpoint,
  checkpoint,
  useRespawn,
  respawnFadeAlpha,
  setRespawnFadeAlpha,
  respawnsRemaining,
  getLastCheckpointScore,
  getLastCheckpointX,
  respawnIcons,
  addRespawn,
  enemies,
  explosions,
  starfieldStars
} from './state';
import { blockSize } from './constants';
import { 
  generateBlocksAhead, 
  generateBackgroundBlocksAhead, 
  generateFarBackgroundBlocksAhead, 
  generateStarfieldAhead
} from './blocks';

// Create an explosion effect
function createExplosion(x: number, y: number, isPlayerExplosion: boolean = false): void {
  // Much more particles for detailed, realistic explosion
  const particleCount = isPlayerExplosion ? 120 : 80; // Increased significantly
  const particles: ExplosionParticle[] = [];
  
  // Base speed - 50% larger for player explosion
  const baseSpeed = isPlayerExplosion ? 7.5 + Math.random() * 9 : 5 + Math.random() * 6;
  
  for (let i = 0; i < particleCount; i++) {
    // More varied angles with randomness
    const baseAngle = (Math.PI * 2 * i) / particleCount;
    const angleVariation = (Math.random() - 0.5) * 0.8; // More variation
    const angle = baseAngle + angleVariation;
    
    // Varied speeds for more realistic explosion
    const speedVariation = 0.7 + Math.random() * 0.6; // 0.7 to 1.3 multiplier
    const speed = baseSpeed * speedVariation;
    
    // For player explosion, mix white and orange particles (about 30% white)
    const isWhite = isPlayerExplosion && Math.random() < 0.3;
    
    // More varied particle sizes
    const sizeVariation = isPlayerExplosion ? (0.8 + Math.random() * 2.2) : (0.5 + Math.random() * 1.8);
    
    particles.push({
      x: 0,
      y: 0,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.0,
      maxLife: 0.6 + Math.random() * 0.6, // More varied lifetimes
      size: sizeVariation,
      color: isWhite ? 'white' : 'orange'
    });
  }
  
  const maxLife = 0.5;
  explosions.push({
    x,
    y,
    radius: 0,
    maxRadius: 40,
    life: maxLife, // Start at maxLife, not 1.0
    maxLife: maxLife,
    particles
  });
}

// Helper function to find the nearest safe platform block near a given x position
function findNearestSafePlatform(targetX: number, searchRadius: number = 300): { x: number; y: number } | null {
  let nearestBlock: { x: number; y: number; distance: number } | null = null;
  
  // Search through all blocks to find the nearest one within search radius
  for (let pile of blockPiles) {
    for (let block of pile.blocks) {
      const blockCenterX = block.x + blockSize / 2;
      const distance = Math.abs(blockCenterX - targetX);
      
      // Only consider blocks within search radius and that are platform tops
      if (distance <= searchRadius) {
        // Check if this is a top block (platform surface)
        let isTopBlock = true;
        for (let otherPile of blockPiles) {
          for (let otherBlock of otherPile.blocks) {
            // If there's a block directly above this one, it's not a top block
            if (otherBlock.x === block.x && otherBlock.y < block.y && Math.abs(otherBlock.y - block.y) < blockSize * 2) {
              isTopBlock = false;
              break;
            }
          }
          if (!isTopBlock) break;
        }
        
        if (isTopBlock && (!nearestBlock || distance < nearestBlock.distance)) {
          nearestBlock = { x: blockCenterX, y: block.y, distance };
        }
      }
    }
  }
  
  return nearestBlock ? { x: nearestBlock.x, y: nearestBlock.y } : null;
}

export function update(canvas: HTMLCanvasElement, deltaTime: number): void {
  // Update star twinkling animation
  for (const star of starfieldStars) {
    if (star.twinklePhase !== undefined && star.twinkleSpeed !== undefined) {
      star.twinklePhase += star.twinkleSpeed * deltaTime * 0.015; // Slightly slower animation
      // Wrap phase around (0 to 1, cycles)
      if (star.twinklePhase >= 1.0) {
        star.twinklePhase = 0;
      }
    }
  }
  
  // Update explosions first - they should continue animating regardless of game state
  for (let i = explosions.length - 1; i >= 0; i--) {
    const explosion = explosions[i];
    if (!explosion) continue;
    
    // Update explosion life
    explosion.life -= 0.02 * deltaTime;
    
    // Update explosion radius (expanding circle)
    // Ensure radius never goes negative
    const lifeRatio = Math.max(0, Math.min(1, explosion.life / explosion.maxLife));
    explosion.radius = explosion.maxRadius * (1 - lifeRatio);
    
    // Update particles with more realistic physics
    for (let particle of explosion.particles) {
      // Apply gravity to particles for more realistic fall
      particle.vy += 0.15 * deltaTime; // Gravity effect
      
      // Update position
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      
      // Air resistance - particles slow down over time
      particle.vx *= Math.pow(0.96, deltaTime);
      particle.vy *= Math.pow(0.96, deltaTime);
      
      // Fade out over time
      particle.life -= (0.015 + Math.random() * 0.01) * deltaTime; // Slight variation in fade speed
    }
    
    // Remove explosion when it's done
    if (explosion.life <= 0) {
      explosions.splice(i, 1);
    }
  }
  
  // Handle game over state
  if (gameState === 'gameOver') {
    const jumpPressed = !!(keys[' '] || keys['ArrowUp'] || keys['w'] || keys['W']);
    if (jumpPressed && !ball.jumpKeyPressed) {
      // Restart handled externally
    }
    ball.jumpKeyPressed = jumpPressed;
    return;
  }
  
  // Handle respawning state (fade-in animation)
  if (gameState === 'respawning') {
    // Fade in over time
    const fadeSpeed = 0.05;
    if (respawnFadeAlpha > 0) {
      setRespawnFadeAlpha(Math.max(0, respawnFadeAlpha - fadeSpeed * deltaTime));
    } else {
      // Fade complete, return to playing
      setGameState('playing');
      setRespawnFadeAlpha(0);
      // Reset gameOverTriggered so falling can be detected again
      setGameOverTriggered(false);
    }
    return;
  }
  
  // Handle falling state
  if (gameState === 'falling') {
    ball.vy += ball.gravity * deltaTime;
    ball.y += ball.vy * deltaTime;
    
    if (ball.y - ball.radius > canvas.height) {
      // Check if we have respawns available
      if (respawnsRemaining > 0) {
        // Ensure we have a checkpoint (fallback to starting position if needed)
        const respawnCheckpoint = checkpoint || { x: blockSize * 1.5, y: -ball.radius };
        
        // Use a respawn
        useRespawn();
        
        // Reset gameOverTriggered so falling can be detected again after respawn
        setGameOverTriggered(false);
        
        // Ensure blocks are generated at checkpoint location before respawning
        // Temporarily move ball to checkpoint to trigger block generation
        const tempBallX = ball.x;
        ball.x = respawnCheckpoint.x;
        generateBlocksAhead();
        generateBackgroundBlocksAhead();
        generateFarBackgroundBlocksAhead();
        ball.x = tempBallX;
        
        // Find a safe platform near the checkpoint to respawn on
        // This prevents respawning over empty space
        const safePlatform = findNearestSafePlatform(respawnCheckpoint.x, 300);
        let respawnX = respawnCheckpoint.x;
        let respawnY = respawnCheckpoint.y;
        
        if (safePlatform) {
          // Use the safe platform position
          respawnX = safePlatform.x;
          respawnY = safePlatform.y;
        }
        
        // Calculate safe respawn position centered relative to camera
        // Camera follows ball at 30% from left edge of screen
        const cameraOffset = canvas.width * 0.3;
        
        // Set camera to respawn position first
        camera.targetX = respawnX - cameraOffset;
        camera.x = camera.targetX;
        
        // Ensure camera doesn't go negative (left boundary)
        if (camera.x < 0) {
          camera.x = 0;
          camera.targetX = 0;
        }
        
        // Respawn ball at safe position
        ball.x = respawnX;
        
        // Ensure ball is not too close to left edge (camera boundary)
        // Ball should be at least cameraOffset + radius from camera position
        const minBallX = camera.x + cameraOffset + ball.radius;
        if (ball.x < minBallX) {
          ball.x = minBallX;
          // Recalculate camera to keep ball centered
          camera.targetX = ball.x - cameraOffset;
          camera.x = camera.targetX;
        }
        
        // Position ball above respawn point, ensuring it's visible on screen
        // Drop from a safe height above the platform
        const dropHeight = 200; // How far above platform to drop from
        ball.y = respawnY - dropHeight;
        // Ensure ball is at least visible on screen (not above top)
        if (ball.y < -ball.radius) {
          ball.y = -ball.radius;
        }
        
        // Reset ball physics
        ball.vx = 0;
        ball.vy = 2; // Small initial downward velocity
        ball.doubleJumpUsed = false;
        ball.onGround = false;
        ball.wasOnGround = false;
        
        // Start fade-in
        setRespawnFadeAlpha(1.0);
        setGameState('respawning');
      } else {
        // No respawns left, game over
        setGameState('gameOver');
        ball.maxDistance = Math.max(ball.maxDistance, ball.x);
        ball.score = Math.floor(ball.maxDistance);
      }
    }
    return;
  }
  
  // Update signal blip animation time
  const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  const isMoving = speed > 0.5;
  
  // Update maxDistance continuously while playing
  if (ball.hasStartedPlaying) {
    ball.maxDistance = Math.max(ball.maxDistance, ball.x);
    ball.score = Math.floor(ball.maxDistance);
  }
  
  // Handle blip animation when ball stops moving
  if (!isMoving && ball.wasMoving) {
    ball.signalBlipTime = 0;
  }
  
  const startingX = blockSize * 1.5;
  if (!ball.hasStartedPlaying && ball.x > startingX + 20) {
    ball.hasStartedPlaying = true;
  }
  
  if (!isMoving && ball.signalBlipTime < 1.0) {
    ball.signalBlipTime += 0.04 * deltaTime;
    if (ball.signalBlipTime > 1.0) {
      ball.signalBlipTime = 1.0;
    }
  }
  
  if (isMoving) {
    ball.signalBlipTime = 0;
  }
  
  ball.wasMoving = isMoving;
  ball.wasOnGround = ball.onGround;
  
  // Apply gravity
  ball.vy += ball.gravity * deltaTime;
  
  // Handle input
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
    const targetSpeed = -ball.speed;
    const speedDiff = targetSpeed - ball.vx;
    ball.vx += speedDiff * ball.acceleration * deltaTime;
    ball.hasMoved = true;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
    const targetSpeed = ball.speed;
    const speedDiff = targetSpeed - ball.vx;
    ball.vx += speedDiff * ball.acceleration * deltaTime;
    ball.hasMoved = true;
  } else {
    if (ball.onGround) {
      ball.vx *= Math.pow(ball.friction, deltaTime);
      if (Math.abs(ball.vx) < 0.1) {
        ball.vx = 0;
      }
    }
  }
  
  // Track if player has moved (any horizontal movement)
  if (Math.abs(ball.vx) > 0.1) {
    ball.hasMoved = true;
  }
  
  // Update position
  ball.x += ball.vx * deltaTime;
  ball.y += ball.vy * deltaTime;
  
  // Update camera
  camera.targetX = ball.x - canvas.width * 0.3;
  camera.x += (camera.targetX - camera.x) * camera.smoothing * deltaTime;
  
  // Generate new blocks
  generateBlocksAhead();
  generateBackgroundBlocksAhead();
  generateFarBackgroundBlocksAhead();
  generateStarfieldAhead(canvas.height);
  
  // Reset platform tracking
  setCurrentPlatform(null);
  ball.onGround = false;
  
  // Check respawn icon collection
  const iconRadius = 20; // Same as ball radius for easy collection
  for (const icon of respawnIcons) {
    if (icon.collected) continue;
    
    const dx = ball.x - icon.x;
    const dy = ball.y - icon.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < ball.radius + iconRadius) {
      // Collected!
      icon.collected = true;
      addRespawn();
    }
  }
  
  // Enemy spawning - random spawns at any time
  // Spawn enemies randomly (2% chance per frame, roughly every 2-3 seconds)
  const spawnChance = 0.02;
  const maxEnemiesOnScreen = 2; // Don't spawn too many at once
  
  // Only spawn if we don't have too many enemies already
  if (enemies.length < maxEnemiesOnScreen && Math.random() < spawnChance) {
    // Spawn enemy off-screen to the right (just outside viewport)
    const spawnX = camera.x + canvas.width + 50; // Just off-screen to the right
    
    // Find the tallest block currently visible on screen
    let tallestBlockY = ground.y; // Default to ground level
    
    for (let pile of blockPiles) {
      for (let block of pile.blocks) {
        // Check if block is on screen or near the spawn area
        const blockScreenX = block.x - camera.x;
        if (blockScreenX >= -200 && blockScreenX <= canvas.width + 200) {
          // Find the top of this column (lowest Y value = highest on screen)
          if (block.y < tallestBlockY) {
            tallestBlockY = block.y;
          }
        }
      }
    }
    
    // Spawn enemy at random height above the tallest block
    // Y values are negative above ground, so we subtract to go higher
    const minHeightAbove = 150; // At least 150px above tallest block
    const maxHeightAbove = 400; // Up to 400px above tallest block
    const heightAbove = minHeightAbove + Math.random() * (maxHeightAbove - minHeightAbove);
    const spawnY = tallestBlockY - heightAbove;
    
    // Enemy flies horizontally left (toward player's original position) at a speed that makes them appear to fly across screen
    // Since camera moves right with player, enemy needs negative vx to appear to move left on screen
    const flySpeed = 4 + Math.random() * 2.5; // Speed relative to world (4-6.5 px/frame)
    
    const newEnemy = {
      x: spawnX,
      y: spawnY,
      vx: -flySpeed, // Negative vx = moves left in world space = appears to fly left-to-right on screen
      vy: 0,
      radius: 12,
      state: 'flying' as const,
      blinkTimer: 0,
      flySpeed: flySpeed, // Store original fly speed
      chargeSpeed: 6.5, // Attack speed
      targetX: 0, // Will be set when attack starts
      targetY: 0, // Will be set when attack starts
      antennaRotation: Math.random() * Math.PI * 2, // Random starting rotation
      floatOffset: 0, // Vertical float offset
      floatSpeed: 0.03 + Math.random() * 0.02 // Random float speed (0.03-0.05)
    };
    
    enemies.push(newEnemy);
  }
  
  // Update enemies
  const alertDistance = 250; // Detection radius - starts blinking red (reduced from 400)
  const attackDistance = 200; // Slightly smaller - starts attacking quickly after detection
  
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy === undefined) continue;
    
    // Update antenna rotation (slow spin)
    enemy.antennaRotation += 0.02 * deltaTime; // Slow rotation speed
    if (enemy.antennaRotation > Math.PI * 2) {
      enemy.antennaRotation -= Math.PI * 2;
    }
    
    // Calculate distance to player
    const dx = ball.x - enemy.x;
    const dy = ball.y - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Update float offset for bobbing effect (only when flying or alerting)
    if (enemy.state === 'flying' || enemy.state === 'alert') {
      enemy.floatOffset += enemy.floatSpeed * deltaTime;
      if (enemy.floatOffset > Math.PI * 2) {
        enemy.floatOffset -= Math.PI * 2;
      }
    }
    
    // Update enemy state based on distance
    if (enemy.state === 'flying') {
      // Fly straight horizontally with vertical bobbing
      enemy.vx = -enemy.flySpeed;
      enemy.vy = Math.sin(enemy.floatOffset) * 1.5; // Vertical oscillation
      
      if (distance < alertDistance) {
        enemy.state = 'alert';
        enemy.blinkTimer = 0;
      }
    } else if (enemy.state === 'alert') {
      // Continue flying horizontally with vertical bobbing while alerting (blinking)
      enemy.vx = -enemy.flySpeed;
      enemy.vy = Math.sin(enemy.floatOffset) * 1.5; // Vertical oscillation
      
      // Update blink timer
      enemy.blinkTimer += 0.3 * deltaTime; // Faster blinking
      
      // Transition to attacking quickly after detection
      if (distance < attackDistance) {
        enemy.state = 'attacking';
        // Lock onto player's position at this moment
        enemy.targetX = ball.x;
        enemy.targetY = ball.y;
        // Calculate direction vector once
        const targetDx = enemy.targetX - enemy.x;
        const targetDy = enemy.targetY - enemy.y;
        const targetDistance = Math.sqrt(targetDx * targetDx + targetDy * targetDy);
        // Set velocity toward target (normalized direction * speed)
        if (targetDistance > 0) {
          enemy.vx = (targetDx / targetDistance) * enemy.chargeSpeed;
          enemy.vy = (targetDy / targetDistance) * enemy.chargeSpeed;
        }
      }
    } else if (enemy.state === 'attacking') {
      // Already locked onto target - continue flying straight toward it
      // Velocity is set once when entering attacking state, don't recalculate
    }
    
    // Update position
    const oldX = enemy.x;
    const oldY = enemy.y;
    enemy.x += enemy.vx * deltaTime;
    enemy.y += enemy.vy * deltaTime;
    
    // Check collision with blocks
    const enemyLeft = enemy.x - enemy.radius;
    const enemyRight = enemy.x + enemy.radius;
    const enemyTop = enemy.y - enemy.radius;
    const enemyBottom = enemy.y + enemy.radius;
    
    let hitBlock = false;
    for (let pile of blockPiles) {
      for (let block of pile.blocks) {
        const blockLeft = block.x;
        const blockRight = block.x + blockSize;
        const blockTop = block.y;
        const blockBottom = block.y + blockSize;
        
        if (enemyRight > blockLeft && enemyLeft < blockRight && 
            enemyBottom > blockTop && enemyTop < blockBottom) {
          // Hit a block! Explode
          hitBlock = true;
          break;
        }
      }
      if (hitBlock) break;
    }
    
    if (hitBlock) {
      // Explosion! Create explosion effect and remove enemy
      createExplosion(enemy.x, enemy.y);
      enemies.splice(i, 1);
      continue;
    }
    
    // Check collision with ball
    if (distance < ball.radius + enemy.radius) {
      // Explosion! Create explosions for both enemy and player
      createExplosion(enemy.x, enemy.y, false); // Enemy explosion
      createExplosion(ball.x, ball.y, true); // Player explosion (larger with white particles)
      enemies.splice(i, 1);
      setGameOverTriggered(true);
      setGameState('falling');
      continue;
    }
    
    // Remove enemies that are far behind (off-screen to the left)
    // Only remove if they've passed the player and are well off-screen
    if (enemy.x < camera.x - 500 && enemy.x < ball.x - 500) {
      enemies.splice(i, 1);
    }
  }
  
  // Check collisions
  const ballLeft = ball.x - ball.radius;
  const ballRight = ball.x + ball.radius;
  const ballTop = ball.y - ball.radius;
  const ballBottom = ball.y + ball.radius;
  
  const collisions: Collision[] = [];
  
  // Collect all collisions
  for (let pile of blockPiles) {
    for (let block of pile.blocks) {
      const blockLeft = block.x;
      const blockRight = block.x + blockSize;
      const blockTop = block.y;
      const blockBottom = block.y + blockSize;
      
      if (ballRight > blockLeft && ballLeft < blockRight && 
          ballBottom > blockTop && ballTop < blockBottom) {
        
        const overlapTop = ballBottom - blockTop;
        const overlapBottom = blockBottom - ballTop;
        const overlapLeft = ballRight - blockLeft;
        const overlapRight = blockRight - ballLeft;
        
        const minOverlap = Math.min(overlapTop, overlapBottom, overlapLeft, overlapRight);
        
        collisions.push({
          block,
          overlapTop,
          overlapBottom,
          overlapLeft,
          overlapRight,
          minOverlap,
        });
      }
    }
  }
  
  // Resolve collisions
  let topCollisionResolved = false;
  
  // First pass: resolve top collisions
  for (const collision of collisions) {
    const block = collision.block;
    const blockTop = block.y;
    const minOverlap = collision.minOverlap;
    
    if (minOverlap === collision.overlapTop && ball.vy > 0 && !topCollisionResolved) {
      ball.y = blockTop - ball.radius;
      
      if (!ball.wasOnGround && ball.vy > 0) {
        ball.vy = -ball.vy * ball.groundBounce;
      } else if (ball.vy > 0) {
        ball.vy = 0;
      }
      
      ball.onGround = ball.vy <= 0.5;
      setCurrentPlatform({
        x: block.x,
        y: block.y,
        width: blockSize,
        height: 5,
      });
      
      // Save checkpoint every time the ball lands (when transitioning from air to ground)
      if (!ball.wasOnGround && ball.onGround && ball.hasStartedPlaying) {
        setCheckpoint(ball.x, ball.y);
      }
      
      if (!ball.wasOnGround) {
        ball.doubleJumpUsed = false;
      }
      
      const blockCenterX = block.x + blockSize / 2;
      const snapThreshold = blockSize * 0.3;
      if (!ball.wasOnGround && Math.abs(ball.x - blockCenterX) < snapThreshold) {
        ball.x = blockCenterX;
      }
      
      topCollisionResolved = true;
      break;
    }
  }
  
  // Second pass: resolve side and bottom collisions
  for (const collision of collisions) {
    const block = collision.block;
    const blockLeft = block.x;
    const blockRight = block.x + blockSize;
    const blockBottom = block.y + blockSize;
    const minOverlap = collision.minOverlap;
    
    if (minOverlap === collision.overlapTop && ball.vy > 0) {
      continue;
    }
    
    if (minOverlap === collision.overlapBottom && ball.vy < 0) {
      ball.y = blockBottom + ball.radius;
      ball.vy = -ball.vy * 0.3;
    } else if (minOverlap === collision.overlapLeft) {
      ball.x = blockLeft - ball.radius;
      if (ball.vx > 0) {
        ball.vx = -ball.vx * ball.wallBounce;
        if (ball.vy > 0) {
          ball.vy *= 0.9;
        }
      } else {
        ball.vx = 0;
      }
      ball.onLeftWall = true;
      ball.doubleJumpUsed = false;
    } else if (minOverlap === collision.overlapRight) {
      ball.x = blockRight + ball.radius;
      if (ball.vx < 0) {
        ball.vx = -ball.vx * ball.wallBounce;
        if (ball.vy > 0) {
          ball.vy *= 0.9;
        }
      } else {
        ball.vx = 0;
      }
      ball.onRightWall = true;
      ball.doubleJumpUsed = false;
    }
  }
  
  // Check if on ground
  if (!currentPlatform) {
    const ballBottom = ball.y + ball.radius;
    if (ballBottom >= ground.y && !gameOverTriggered) {
      setGameOverTriggered(true);
      setGameState('falling');
    }
  }
  
  // Calculate distance from ground/platform for jump buffer
  let distanceFromSurface = Infinity;
  if (currentPlatform) {
    distanceFromSurface = currentPlatform.y - (ball.y + ball.radius);
  } else {
    distanceFromSurface = ground.y - (ball.y + ball.radius);
  }
  const canJumpFromGround = ball.onGround || (distanceFromSurface >= 0 && distanceFromSurface <= ball.jumpBufferDistance);
  
  // Calculate distances from walls for wall jump buffer
  const distanceFromLeftWall = ball.x - ball.radius;
  const distanceFromRightWall = canvas.width - (ball.x + ball.radius);
  
  ball.nearLeftWall = distanceFromLeftWall <= ball.wallJumpBufferDistance && distanceFromLeftWall >= 0;
  ball.nearRightWall = distanceFromRightWall <= ball.wallJumpBufferDistance && distanceFromRightWall >= 0;
  
  // Check if jump key is pressed
  const jumpPressed = !!(keys[' '] || keys['ArrowUp'] || keys['w'] || keys['W']);
  const jumpJustPressed = jumpPressed && !ball.jumpKeyPressed;
  ball.jumpKeyPressed = jumpPressed;
  
  const canJumpFromSurface = canJumpFromGround || ball.onLeftWall || ball.onRightWall || ball.nearLeftWall || ball.nearRightWall;
  const canDoubleJump = !ball.doubleJumpUsed && !canJumpFromSurface;
  const canJump = canJumpFromSurface || canDoubleJump;
  
  // Handle jump input
  if (jumpJustPressed && canJump) {
    ball.vy = -ball.jumpPower;
    ball.hasJumped = true;
    
    if (ball.onLeftWall || (ball.nearLeftWall && !ball.nearRightWall)) {
      ball.vx = ball.wallJumpPush;
      ball.onLeftWall = false;
      ball.doubleJumpUsed = false;
    } else if (ball.onRightWall || (ball.nearRightWall && !ball.nearLeftWall)) {
      ball.vx = -ball.wallJumpPush;
      ball.onRightWall = false;
    } else if (ball.nearLeftWall && ball.nearRightWall) {
      if (distanceFromLeftWall < distanceFromRightWall) {
        ball.vx = ball.wallJumpPush;
      } else {
        ball.vx = -ball.wallJumpPush;
      }
    } else if (canJumpFromSurface) {
      // Regular jump
    } else {
      ball.doubleJumpUsed = true;
    }
    
    ball.onGround = false;
  }
  
  // Fade out instructions when player has moved and jumped
  if (ball.hasMoved && ball.hasJumped && ball.instructionFadeAlpha > 0) {
    ball.instructionFadeAlpha = Math.max(0, ball.instructionFadeAlpha - 0.02 * deltaTime);
  }
  
  // Reset wall contact states
  ball.onLeftWall = false;
  ball.onRightWall = false;
  
  // Left boundary
  if (ball.x - ball.radius < camera.x) {
    ball.x = camera.x + ball.radius;
    ball.vx = Math.max(0, ball.vx);
  }
}
