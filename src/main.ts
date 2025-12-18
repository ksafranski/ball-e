import { ground, ball } from './state';
import { blockSize } from './constants';
import { 
  initializeBlocks, 
  initializeBackgroundBlocks, 
  initializeFarBackgroundBlocks, 
  initializeStarfield 
} from './blocks';
import { updatePlatformPositions } from './platforms';
import { setupInputHandlers } from './input';
import { gameLoop } from './game';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas element not found');
}

const ctx = canvas.getContext('2d');
if (!ctx) {
  throw new Error('Could not get 2D context');
}

function resizeCanvas(): void {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  
  // Update ground position
  ground.y = canvas.height;
  
  // Regenerate blocks
  initializeBlocks();
  initializeBackgroundBlocks();
  initializeFarBackgroundBlocks();
  initializeStarfield(canvas.height);
  updatePlatformPositions();
  
  // Position ball at top of viewport (only on initial setup)
  if (ball.x === 0 && ball.y === 0) {
    ball.x = blockSize * 1.5;
    ball.y = -ball.radius;
    ball.vy = 2;
    ball.score = 0;
    ball.maxDistance = 0;
    ball.hasStartedPlaying = false;
    ball.hasMoved = false;
    ball.hasJumped = false;
    ball.instructionFadeAlpha = 1.0;
  }
}

// Initialize
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
setupInputHandlers();

// Start game loop
gameLoop(ctx, canvas);
