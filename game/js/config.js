// config.js — every tuning number for Void Harvest lives here, so balancing
// never means hunting through the simulation or the renderer.

export const CONFIG = {
  width: 1280,
  height: 720,
  // The playfield is the whole canvas; the HUD sits on top of it.
  player: {
    radius: 19,
    accel: 2600,
    maxSpeed: 420,
    drag: 3.2,
    fireCooldown: 0.14,
    bulletSpeed: 780,
    hull: 3,
    invulnerableSeconds: 2.0,
  },
  bullets: {
    radius: 5,
    life: 0.9,
  },
  // Points per kill, before the combo multiplier and the close-range bonus.
  points: {
    dart: 50,
    splitter: 80,
    shardling: 30,
    brute: 150,
    core: 25,
    riskBonus: 0.5, // +50% when the kill happens within riskRange px of the ship
    riskRange: 150,
  },
  combo: {
    max: 5,
    // Collecting a core raises the multiplier by one step; taking a hit resets it.
    coreSteps: 8,
    windowSeconds: 4,
  },
  cores: {
    radius: 7,
    lifeSeconds: 7,
    magnetRadius: 260,
    pullSpeed: 520,
  },
  powerups: {
    dropChance: 0.09,
    spreadSeconds: 12,
    aegisHits: 1,
    magnetSeconds: 10,
  },
  waves: {
    betweenSeconds: 3.0,
    // Spawn budget grows with the wave: base + perWave * (wave - 1).
    baseBudget: 6,
    perWave: 4,
    maxAlive: 26,
    spawnInterval: 0.55,
  },
  enemy: {
    dart: { radius: 13, hp: 1, speed: 240, turn: 3.2 },
    splitter: { radius: 19, hp: 2, speed: 130, turn: 2.0 },
    shardling: { radius: 9, hp: 1, speed: 300, turn: 4.0 },
    brute: { radius: 30, hp: 4, speed: 72, turn: 1.2 },
  },
  particles: {
    max: 420,
  },
  colors: {
    background: '#070b1d',
    star: '#cdd7ff',
    player: '#5cf2c8',
    playerGlow: '#1de9b6',
    bullet: '#ffe45c',
    core: '#ff9de2',
    dart: '#ff5d73',
    splitter: '#ff9f43',
    shardling: '#ff5d73',
    brute: '#b388ff',
    text: '#eaf2ff',
    dim: '#8fa3c8',
    danger: '#ff5d73',
  },
};
