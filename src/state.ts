import type { Ball, BlockPile, Camera, Ground, Platform, Star, GameState, Keys, RespawnIcon, Enemy, Explosion } from './types';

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

// Checkpoint and respawn system
export interface Checkpoint {
  x: number;
  y: number;
}

export let checkpoint: Checkpoint | null = null;
export let respawnsRemaining = 3;
export let respawnFadeAlpha = 1.0; // 1.0 = fully faded, 0.0 = fully visible
let lastCheckpointScore = 0; // Track score when checkpoint was last saved
let lastCheckpointX = 0; // Track x position when checkpoint was last saved
let lastRespawnIconX = 0; // Track x position of last respawn icon spawned

export function setCheckpoint(x: number, y: number): void {
  checkpoint = { x, y };
  lastCheckpointScore = ball.score;
  lastCheckpointX = x;
}

export function getLastCheckpointScore(): number {
  return lastCheckpointScore;
}

export function getLastCheckpointX(): number {
  return lastCheckpointX;
}

export function setRespawnFadeAlpha(alpha: number): void {
  respawnFadeAlpha = alpha;
}

export function useRespawn(): boolean {
  if (respawnsRemaining > 0) {
    respawnsRemaining--;
    return true;
  }
  return false;
}

export function resetRespawns(): void {
  respawnsRemaining = 3;
  checkpoint = null;
  respawnFadeAlpha = 1.0;
  lastCheckpointScore = 0;
  lastCheckpointX = 0;
  lastRespawnIconX = 0;
  respawnIcons.length = 0;
  enemies.length = 0;
  explosions.length = 0;
}

export function getLastRespawnIconX(): number {
  return lastRespawnIconX;
}

export function setLastRespawnIconX(x: number): void {
  lastRespawnIconX = x;
}

export function addRespawn(): void {
  respawnsRemaining++;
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
export const respawnIcons: RespawnIcon[] = [];
export const enemies: Enemy[] = [];
export const explosions: Explosion[] = [];

// Ball state
export const ball: Ball = {
  x: 0,
  y: 0,
  radius: 20,
  vx: 0,
  vy: 0,
  speed: 8.5,
  jumpPower: 13,
  gravity: 0.7,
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
