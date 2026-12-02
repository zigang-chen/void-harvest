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
    boss: 500,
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
    bossEvery: 5, // v3: every 5th wave is a boss wave
  },
  enemy: {
    dart: { radius: 13, hp: 1, speed: 240, turn: 3.2 },
    splitter: { radius: 19, hp: 2, speed: 130, turn: 2.0 },
    shardling: { radius: 9, hp: 1, speed: 300, turn: 4.0 },
    brute: { radius: 30, hp: 4, speed: 72, turn: 1.2 },
    // v3 boss: a huge spiked shard-mother. Slow, but it spawns shardlings
    // and takes thirty hits. Worth 500 base points.
    boss: { radius: 62, hp: 30, speed: 58, turn: 0.9 },
  },
  boss: {
    points: 500,
    spawnInterval: 5.0, // seconds between shardling spawns while alive
    spawnBatch: 2,
  },
  particles: {
    max: 650, // v3: denser bursts for bigger kill moments
  },
  colors: {
    background: '#05081a', // v3: deeper void so the neon pops harder
    star: '#cdd7ff',
    player: '#5cf2c8',
    playerGlow: '#1de9b6',
    bullet: '#ffe45c',
    core: '#ff9de2',
    dart: '#ff4d6d', // v3: hotter red needle
    splitter: '#ffb020', // v3: amber diamond, now clearly distinct from dart
    shardling: '#ff7a3c', // v3: orange spark, distinct from both
    brute: '#b388ff',
    boss: '#ff2e63', // v3: crimson-magenta boss
    bossCore: '#ffd166',
    text: '#eaf2ff',
    dim: '#8fa3c8',
    danger: '#ff5d73',
  },
};
