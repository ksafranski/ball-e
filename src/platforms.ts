import { platforms, blockPiles } from './state';
import { blockSize } from './constants';
import type { Block } from './types';

export function updatePlatformPositions(): void {
  platforms.length = 0;
  
  // Create platforms from block tops
  const topBlocks = new Map<number, Block>();
  
  for (let pile of blockPiles) {
    for (let block of pile.blocks) {
      const key = Math.floor(block.x / blockSize) * blockSize;
      if (!topBlocks.has(key) || topBlocks.get(key)!.y > block.y) {
        topBlocks.set(key, block);
      }
    }
  }
  
  // Convert top blocks to platforms
  for (let [x, block] of topBlocks) {
    platforms.push({
      x: block.x,
      y: block.y,
      width: blockSize,
      height: 5,
      isBlock: true,
    });
  }
}
