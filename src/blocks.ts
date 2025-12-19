import type { Block, BlockPile } from './types';
import { 
  ball, 
  blockPiles, 
  backgroundBlockPiles, 
  farBackgroundBlockPiles, 
  starfieldStars,
  camera,
  ground,
  respawnIcons,
  respawnsRemaining,
  getLastRespawnIconX,
  setLastRespawnIconX
} from './state';
import type { RespawnIcon } from './types';
import { 
  blockSize, 
  generationDistance, 
  cleanupDistance,
  backgroundParallaxSpeed,
  farBackgroundParallaxSpeed,
  starfieldDensity
} from './constants';

// Generate a single block pile at a specific x position
export function generateBlockPile(pileX: number): BlockPile {
  const pile: Block[] = [];
  const pileWidth = 2 + Math.floor(Math.random() * 4); // 2-5 blocks wide
  const maxHeight = 2 + Math.floor(Math.random() * 5); // 2-6 blocks tall
  
  for (let x = 0; x < pileWidth; x++) {
    const columnHeight = 1 + Math.floor(Math.random() * maxHeight);
    const alignedPileX = Math.round(pileX / blockSize) * blockSize;
    
    for (let y = 0; y < columnHeight; y++) {
      pile.push({
        x: alignedPileX + x * blockSize,
        y: ground.y - (y + 1) * blockSize,
      });
    }
  }
  
  return { x: pileX, blocks: pile };
}

// Generate a guaranteed starting platform at x=0
export function generateStartingPlatform(): BlockPile {
  const pile: Block[] = [];
  const platformWidth = 4;
  const platformHeight = 2;
  const alignedPileX = 0;
  
  for (let x = 0; x < platformWidth; x++) {
    for (let y = 0; y < platformHeight; y++) {
      pile.push({
        x: alignedPileX + x * blockSize,
        y: ground.y - (y + 1) * blockSize,
      });
    }
  }
  
  return { x: 0, blocks: pile };
}

// Initialize with starting blocks
export function initializeBlocks(): void {
  blockPiles.length = 0;
  blockPiles.push(generateStartingPlatform());
  for (let x = 200; x < 2000; x += 200) {
    blockPiles.push(generateBlockPile(Math.round(x)));
  }
}

// Helper function to find a block at a given x position
export function findBlockTopAtX(targetX: number): number | null {
  for (let pile of blockPiles) {
    for (let block of pile.blocks) {
      if (targetX >= block.x && targetX < block.x + blockSize) {
        return block.y;
      }
    }
  }
  return null;
}

// Generate new blocks as player progresses
export function generateBlocksAhead(): void {
  if (blockPiles.length === 0) return;
  
  let maxX = 0;
  for (let pile of blockPiles) {
    for (let block of pile.blocks) {
      maxX = Math.max(maxX, block.x);
    }
  }
  
  const playerWorldX = ball.x;
  const generateUntil = playerWorldX + generationDistance;
  
  while (maxX < generateUntil) {
    const nextPileX = Math.round(maxX + 100 + Math.random() * 200);
    const newPile = generateBlockPile(nextPileX);
    blockPiles.push(newPile);
    
    // Possibly generate a respawn icon above this pile
    generateRespawnIconForPile(newPile);
    
    maxX = nextPileX + blockSize * 5;
  }
  
  const cameraWorldX = camera.x;
  blockPiles.forEach((pile, index) => {
    if (pile.blocks.length > 0) {
      const pileRight = Math.max(...pile.blocks.map(b => b.x));
      if (pileRight < cameraWorldX - cleanupDistance) {
        blockPiles.splice(index, 1);
      }
    }
  });
  
  // Clean up respawn icons that are far behind
  for (let i = respawnIcons.length - 1; i >= 0; i--) {
    const icon = respawnIcons[i];
    if (icon.x < cameraWorldX - cleanupDistance || icon.collected) {
      respawnIcons.splice(i, 1);
    }
  }
}

// Generate a respawn icon above a block pile (with distance-based spawning)
function generateRespawnIconForPile(pile: BlockPile): void {
  // Use window.innerWidth as screen length (approximate)
  const screenLength = typeof window !== 'undefined' ? window.innerWidth : 1920;
  
  // Calculate required distance based on respawns remaining
  // More respawns = longer distance between tokens
  // 3 respawns: 12 screen lengths (very rare)
  // 2 respawns: 8 screen lengths
  // 1 respawn: 5 screen lengths
  // 0 respawns: 3 screen lengths (minimum)
  let requiredDistance: number;
  if (respawnsRemaining >= 3) {
    requiredDistance = 12 * screenLength; // Very rare when they have plenty
  } else if (respawnsRemaining === 2) {
    requiredDistance = 8 * screenLength;
  } else if (respawnsRemaining === 1) {
    requiredDistance = 5 * screenLength;
  } else {
    requiredDistance = 3 * screenLength; // Minimum distance
  }
  
  // Check if we've traveled far enough since last respawn icon
  const lastIconX = getLastRespawnIconX();
  const pileCenterX = pile.x + (pile.blocks.length > 0 ? blockSize / 2 : 0);
  const distanceSinceLastIcon = pileCenterX - lastIconX;
  
  // Don't spawn if we haven't traveled far enough
  if (distanceSinceLastIcon < requiredDistance) {
    return;
  }
  
  // Find the highest block in the pile
  let highestBlock = pile.blocks[0];
  for (const block of pile.blocks) {
    if (block.y < highestBlock.y) {
      highestBlock = block;
    }
  }
  
  // Position icon above the highest block
  // Double jump height: jumpPower * 2 ≈ 30, with gravity the total height is roughly 200-250px
  // Use 220px to be safe
  const doubleJumpHeight = 220;
  const iconY = highestBlock.y - doubleJumpHeight;
  
  // Check minimum distance from existing icons (minimum 400 pixels apart)
  const minDistance = 400;
  let tooClose = false;
  for (const existingIcon of respawnIcons) {
    if (existingIcon.collected) continue;
    
    const dx = pileCenterX - existingIcon.x;
    const dy = iconY - existingIcon.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < minDistance) {
      tooClose = true;
      break;
    }
  }
  
  // Only spawn if not too close to existing icons
  if (!tooClose) {
    respawnIcons.push({
      x: pileCenterX,
      y: iconY,
      collected: false
    });
    // Update last respawn icon position
    setLastRespawnIconX(pileCenterX);
  }
}

// Generate a single background block pile
export function generateBackgroundBlockPile(pileX: number): BlockPile {
  const pile: Block[] = [];
  const pileWidth = 3 + Math.floor(Math.random() * 5);
  const maxHeight = 3 + Math.floor(Math.random() * 6);
  
  for (let x = 0; x < pileWidth; x++) {
    const columnHeight = 1 + Math.floor(Math.random() * maxHeight);
    const alignedPileX = Math.round(pileX / blockSize) * blockSize;
    
    for (let y = 0; y < columnHeight; y++) {
      pile.push({
        x: alignedPileX + x * blockSize,
        y: ground.y - (y + 1) * blockSize,
      });
    }
  }
  
  return { x: pileX, blocks: pile };
}

// Initialize background blocks
export function initializeBackgroundBlocks(): void {
  backgroundBlockPiles.length = 0;
  for (let x = 0; x < 3000; x += 150) {
    backgroundBlockPiles.push(generateBackgroundBlockPile(Math.round(x)));
  }
}

// Generate new background blocks as player progresses
export function generateBackgroundBlocksAhead(): void {
  let maxX = 0;
  if (backgroundBlockPiles.length > 0) {
    for (let pile of backgroundBlockPiles) {
      for (let block of pile.blocks) {
        maxX = Math.max(maxX, block.x);
      }
    }
  }
  
  const playerWorldX = ball.x;
  const generateUntil = playerWorldX + generationDistance * 2;
  
  while (maxX < generateUntil) {
    const nextPileX = Math.round(maxX + 100 + Math.random() * 200);
    backgroundBlockPiles.push(generateBackgroundBlockPile(nextPileX));
    maxX = nextPileX + blockSize * 7;
  }
  
  const cameraWorldX = camera.x;
  const parallaxAdjustedCameraX = cameraWorldX * backgroundParallaxSpeed;
  
  for (let i = backgroundBlockPiles.length - 1; i >= 0; i--) {
    const pile = backgroundBlockPiles[i];
    if (pile && pile.blocks.length > 0) {
      const pileRight = Math.max(...pile.blocks.map(b => b.x));
      if (pileRight < parallaxAdjustedCameraX - cleanupDistance * 2) {
        backgroundBlockPiles.splice(i, 1);
      }
    }
  }
}

// Generate a single far background block pile
export function generateFarBackgroundBlockPile(pileX: number): BlockPile {
  const pile: Block[] = [];
  const pileWidth = 4 + Math.floor(Math.random() * 6);
  const maxHeight = 5 + Math.floor(Math.random() * 8);
  
  for (let x = 0; x < pileWidth; x++) {
    const columnHeight = 2 + Math.floor(Math.random() * maxHeight);
    const alignedPileX = Math.round(pileX / blockSize) * blockSize;
    
    for (let y = 0; y < columnHeight; y++) {
      pile.push({
        x: alignedPileX + x * blockSize,
        y: ground.y - (y + 1) * blockSize,
      });
    }
  }
  
  return { x: pileX, blocks: pile };
}

// Initialize far background blocks
export function initializeFarBackgroundBlocks(): void {
  farBackgroundBlockPiles.length = 0;
  for (let x = 0; x < 4000; x += 200) {
    farBackgroundBlockPiles.push(generateFarBackgroundBlockPile(Math.round(x)));
  }
}

// Generate new far background blocks as player progresses
export function generateFarBackgroundBlocksAhead(): void {
  let maxX = 0;
  if (farBackgroundBlockPiles.length > 0) {
    for (let pile of farBackgroundBlockPiles) {
      for (let block of pile.blocks) {
        maxX = Math.max(maxX, block.x);
      }
    }
  }
  
  const playerWorldX = ball.x;
  const generateUntil = playerWorldX + generationDistance * 2.5;
  
  while (maxX < generateUntil) {
    const nextPileX = Math.round(maxX + 150 + Math.random() * 250);
    farBackgroundBlockPiles.push(generateFarBackgroundBlockPile(nextPileX));
    maxX = nextPileX + blockSize * 9;
  }
  
  const cameraWorldX = camera.x;
  const parallaxAdjustedCameraX = cameraWorldX * farBackgroundParallaxSpeed;
  
  for (let i = farBackgroundBlockPiles.length - 1; i >= 0; i--) {
    const pile = farBackgroundBlockPiles[i];
    if (pile && pile.blocks.length > 0) {
      const pileRight = Math.max(...pile.blocks.map(b => b.x));
      if (pileRight < parallaxAdjustedCameraX - cleanupDistance * 2.5) {
        farBackgroundBlockPiles.splice(i, 1);
      }
    }
  }
}

// Initialize starfield
export function initializeStarfield(canvasHeight: number): void {
  starfieldStars.length = 0;
  const worldWidth = 15000;
  const worldHeight = canvasHeight;
  const totalStars = Math.floor(worldWidth * worldHeight * starfieldDensity);
  
  for (let i = 0; i < totalStars; i++) {
    const shouldTwinkle = Math.random() < 0.5; // 50% of stars twinkle
    starfieldStars.push({
      x: Math.random() * worldWidth,
      y: Math.random() * worldHeight,
      size: Math.random() * 1.5 + 0.5,
      brightness: Math.random() * 0.5 + 0.5,
      twinklePhase: shouldTwinkle ? Math.random() : undefined, // Random starting phase if twinkling
      twinkleSpeed: shouldTwinkle ? 0.3 + Math.random() * 0.4 : undefined, // Speed between 0.3 and 0.7
    });
  }
}

// Generate more stars as player progresses
export function generateStarfieldAhead(canvasHeight: number): void {
  let maxX = 0;
  if (starfieldStars.length > 0) {
    for (let star of starfieldStars) {
      maxX = Math.max(maxX, star.x);
    }
  }
  
  const playerWorldX = ball.x;
  const generateUntil = playerWorldX + generationDistance * 5;
  const worldHeight = canvasHeight;
  
  while (maxX < generateUntil) {
    const chunkWidth = 1000;
    const starsInChunk = Math.floor(chunkWidth * worldHeight * starfieldDensity);
    
    for (let i = 0; i < starsInChunk; i++) {
      const shouldTwinkle = Math.random() < 0.5; // 50% of stars twinkle
      starfieldStars.push({
        x: maxX + Math.random() * chunkWidth,
        y: Math.random() * worldHeight,
        size: Math.random() * 1.5 + 0.5,
        brightness: Math.random() * 0.5 + 0.5,
        twinklePhase: shouldTwinkle ? Math.random() : undefined, // Random starting phase if twinkling
        twinkleSpeed: shouldTwinkle ? 0.3 + Math.random() * 0.4 : undefined, // Speed between 0.3 and 0.7
      });
    }
    
    maxX += chunkWidth;
  }
  
  const cameraWorldX = camera.x;
  const cleanupThreshold = cameraWorldX - cleanupDistance * 40;
  
  for (let i = starfieldStars.length - 1; i >= 0; i--) {
    const star = starfieldStars[i];
    if (star && star.x < cleanupThreshold) {
      starfieldStars.splice(i, 1);
    }
  }
}
