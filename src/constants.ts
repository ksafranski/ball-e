// Game constants
export const blockSize = 45; // Size of each block
export const blockBaseColor = '#5a6a7a'; // Blueish grey for all blocks

// Background blocks for depth effect
export const backgroundBlockBaseColor = '#2a3540'; // Darker blueish grey
export const backgroundParallaxSpeed = 0.3; // Move at 30% of camera speed

// Far background blocks for deeper parallax effect
export const farBackgroundBlockBaseColor = '#1a2228'; // Even darker blueish grey
export const farBackgroundParallaxSpeed = 0.15; // Move at 15% of camera speed

// Starfield for deepest parallax layer
export const starfieldParallaxSpeed = 0.05; // Move at 5% of camera speed
export const starfieldDensity = 0.0003; // Stars per pixel squared

// Procedural block generation
export const generationDistance = 2000; // Generate blocks up to this distance ahead
export const cleanupDistance = 500; // Remove blocks this far behind camera
