import type { Ball, BlockPile, Camera, Ground, Platform, Star, GameState, Keys } from './types';

// Initialize ground first
export const ground: Ground = {
  y: 0, // Will be set by resizeCanvas
  height: 50,
};

// Platforms array (will be initialized by updatePlatformPositions)
export const platforms: Platform[] = [];

// Track which platform the ball is on
export let currentPlatform: Platform | null = null;

export function setCurrentPlatform(platform: Platform | null): void {
  currentPlatform = platform;
}

// Game state
export let gameState: GameState = 'playing';
export let gameOverTriggered = false;

export function setGameState(state: GameState): void {
  gameState = state;
}

export function setGameOverTriggered(value: boolean): void {
  gameOverTriggered = value;
}

// Camera system
export const camera: Camera = {
  x: 0, // Camera offset
  targetX: 0, // Target position to follow ball
  smoothing: 0.1, // Camera follow smoothing
};

// Block system - randomly shaped piles
export const blockPiles: BlockPile[] = [];
export const backgroundBlockPiles: BlockPile[] = [];
export const farBackgroundBlockPiles: BlockPile[] = [];
export const starfieldStars: Star[] = [];

// Ball state
export const ball: Ball = {
  x: 0,
  y: 0,
  radius: 20,
  vx: 0,
  vy: 0,
  speed: 10,
  jumpPower: 15,
  gravity: 0.8,
  friction: 0.85,
  acceleration: 0.15,
  groundBounce: 0.3,
  wallBounce: 0.7,
  onGround: false,
  wasOnGround: false,
  jumpBufferDistance: 15,
  wallJumpBufferDistance: 5,
  onLeftWall: false,
  onRightWall: false,
  nearLeftWall: false,
  nearRightWall: false,
  wallJumpPush: 8,
  doubleJumpUsed: false,
  jumpKeyPressed: false,
  eyeAngle: 0,
  signalBlipTime: 0,
  wasMoving: false,
  score: 0,
  maxDistance: 0,
  hasStartedPlaying: false,
  hasMoved: false,
  hasJumped: false,
  instructionFadeAlpha: 1.0,
};

// Input handling
export const keys: Keys = {};
