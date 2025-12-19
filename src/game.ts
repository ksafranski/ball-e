import { 
  ball, 
  camera,
  setGameState,
  setGameOverTriggered,
  gameState,
  keys,
  resetRespawns,
  setCheckpoint,
  respawnIcons,
  ground,
  setLastRespawnIconX
} from './state';
import { blockSize } from './constants';
import { 
  initializeBlocks, 
  initializeBackgroundBlocks, 
  initializeFarBackgroundBlocks, 
  initializeStarfield 
} from './blocks';
import { updatePlatformPositions } from './platforms';
import { update } from './physics';
import { draw } from './renderer';

export function restartGame(): void {
  setGameState('playing');
  setGameOverTriggered(false);
  
  // Reset respawns and checkpoint
  resetRespawns();
  
  // Reset camera
  camera.x = 0;
  camera.targetX = 0;
  
  // Regenerate blocks
  const canvasHeight = window.innerHeight;
  initializeBlocks();
  initializeBackgroundBlocks();
  initializeFarBackgroundBlocks();
  initializeStarfield(canvasHeight);
  updatePlatformPositions();
  
  // Position ball at top of viewport
  ball.x = blockSize * 1.5;
  ball.y = -ball.radius;
  
  // Set initial checkpoint at starting position
  setCheckpoint(ball.x, ball.y);
  
  // Initialize last respawn icon position to starting position
  // This ensures the first icon can spawn after the required distance
  setLastRespawnIconX(ball.x);
  
  // Reset ball state
  ball.vx = 0;
  ball.vy = 2;
  ball.score = 0;
  ball.maxDistance = 0;
  ball.hasStartedPlaying = false;
  ball.onGround = false;
  ball.wasOnGround = false;
  ball.doubleJumpUsed = false;
  ball.jumpKeyPressed = false;
  ball.eyeAngle = 0;
  ball.signalBlipTime = 0;
  ball.wasMoving = false;
  ball.hasMoved = false;
  ball.hasJumped = false;
  ball.instructionFadeAlpha = 1.0;
}

let lastFrameTime = performance.now();

export function gameLoop(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
  const currentTime = performance.now();
  const deltaTime = (currentTime - lastFrameTime) / (1000 / 60); // Normalize to 60fps (16.67ms per frame)
  lastFrameTime = currentTime;
  
  // Clamp delta time to prevent huge jumps (e.g., when tab is inactive)
  const clampedDelta = Math.min(deltaTime, 2.0); // Cap at 2x speed (30fps minimum)
  
  // Check for restart in game over state
  if (gameState === 'gameOver') {
    const jumpPressed = !!(keys[' '] || keys['ArrowUp'] || keys['w'] || keys['W']);
    if (jumpPressed && !ball.jumpKeyPressed) {
      restartGame();
    }
    ball.jumpKeyPressed = jumpPressed;
  }
  
  update(canvas, clampedDelta);
  draw(ctx, canvas, clampedDelta);
  requestAnimationFrame(() => gameLoop(ctx, canvas));
}
