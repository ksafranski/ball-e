// Types and Interfaces
export interface Block {
  x: number;
  y: number;
}

export interface BlockPile {
  x: number;
  blocks: Block[];
}

export interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
  isBlock?: boolean;
}

export interface Camera {
  x: number;
  targetX: number;
  smoothing: number;
}

export interface Ground {
  y: number;
  height: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
}

export interface RespawnIcon {
  x: number;
  y: number;
  collected: boolean;
}

export interface Ball {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  speed: number;
  jumpPower: number;
  gravity: number;
  friction: number;
  acceleration: number;
  groundBounce: number;
  wallBounce: number;
  onGround: boolean;
  wasOnGround: boolean;
  jumpBufferDistance: number;
  wallJumpBufferDistance: number;
  onLeftWall: boolean;
  onRightWall: boolean;
  nearLeftWall: boolean;
  nearRightWall: boolean;
  wallJumpPush: number;
  doubleJumpUsed: boolean;
  jumpKeyPressed: boolean;
  eyeAngle: number;
  signalBlipTime: number;
  wasMoving: boolean;
  score: number;
  maxDistance: number;
  hasStartedPlaying: boolean;
  hasMoved: boolean;
  hasJumped: boolean;
  instructionFadeAlpha: number;
}

export interface Collision {
  block: Block;
  overlapTop: number;
  overlapBottom: number;
  overlapLeft: number;
  overlapRight: number;
  minOverlap: number;
}

export type GameState = 'playing' | 'falling' | 'gameOver' | 'respawning';

export interface Keys {
  [key: string]: boolean;
}
