import type { Block, BlockPile } from './types';
import { 
  ball, 
  blockPiles, 
  backgroundBlockPiles, 
  farBackgroundBlockPiles, 
  starfieldStars,
  camera,
  ground 
} from './state';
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
    blockPiles.push(generateBlockPile(nextPileX));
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
    starfieldStars.push({
      x: Math.random() * worldWidth,
      y: Math.random() * worldHeight,
      size: Math.random() * 1.5 + 0.5,
      brightness: Math.random() * 0.5 + 0.5,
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
      starfieldStars.push({
        x: maxX + Math.random() * chunkWidth,
        y: Math.random() * worldHeight,
        size: Math.random() * 1.5 + 0.5,
        brightness: Math.random() * 0.5 + 0.5,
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
