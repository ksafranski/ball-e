import type { Collision } from './types';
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
  addRespawn
} from './state';
import { blockSize } from './constants';
import { 
  generateBlocksAhead, 
  generateBackgroundBlocksAhead, 
  generateFarBackgroundBlocksAhead, 
  generateStarfieldAhead
} from './blocks';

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

export function update(canvas: HTMLCanvasElement): void {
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
      setRespawnFadeAlpha(Math.max(0, respawnFadeAlpha - fadeSpeed));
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
    ball.vy += ball.gravity;
    ball.y += ball.vy;
    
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
    ball.signalBlipTime += 0.04;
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
  ball.vy += ball.gravity;
  
  // Handle input
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
    const targetSpeed = -ball.speed;
    const speedDiff = targetSpeed - ball.vx;
    ball.vx += speedDiff * ball.acceleration;
    ball.hasMoved = true;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
    const targetSpeed = ball.speed;
    const speedDiff = targetSpeed - ball.vx;
    ball.vx += speedDiff * ball.acceleration;
    ball.hasMoved = true;
  } else {
    if (ball.onGround) {
      ball.vx *= ball.friction;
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
  ball.x += ball.vx;
  ball.y += ball.vy;
  
  // Update camera
  camera.targetX = ball.x - canvas.width * 0.3;
  camera.x += (camera.targetX - camera.x) * camera.smoothing;
  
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
    ball.instructionFadeAlpha = Math.max(0, ball.instructionFadeAlpha - 0.02);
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
