// main.js — the game loop and the state machine: title, playing, paused and
// game over. It also stages the demo scenes (?demo=title|play|wave|boss|over)
// that the screenshots are taken from, so every shot is reproducible.

import { CONFIG } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');

const BEST_KEY = 'void-harvest-best';
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
} catch {
  best = 0;
}

function saveBest(score) {
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Best score is a nicety, never a crash.
    }
  }
}

// A load or script error must be visible to a headless check, not silent.
window.addEventListener('error', (event) => {
  document.title = `ERR: ${event.message}`;
});

function makeWorld(seed) {
  return new World(seed);
}

let world = makeWorld((Math.random() * 1e9) | 0);
let mode = 'title'; // 'title' | 'playing' | 'paused' | 'over'
let banner = '';
let bannerUntil = 0;
let lastWave = 0;
let readyMarked = false;

function showBanner(text, seconds) {
  banner = text;
  bannerUntil = world.time + seconds;
}

function startGame() {
  world = makeWorld((Math.random() * 1e9) | 0);
  mode = 'playing';
  lastWave = 0;
  showBanner('WAVE 1', 1.6);
  sounds.unlock();
}

function endGame() {
  mode = 'over';
  saveBest(world.score);
  sounds.gameOver();
}

function seedAmbientShards(count) {
  // Decorative drifters for the title backdrop: they never collide.
  for (let i = 0; i < count; i++) {
    const kinds = ['dart', 'splitter', 'brute'];
    const kind = kinds[i % kinds.length];
    world.enemies.push({
      id: 1000 + i,
      kind,
      x: 120 + ((i * 173) % 1040),
      y: 140 + ((i * 97) % 420),
      vx: 20 + (i % 3) * 14,
      vy: 12 + (i % 2) * 10,
      angle: 0.6 + i * 0.7,
      radius: CONFIG.enemy[kind].radius,
      hp: 1,
      maxHp: 1,
      speed: 30,
      turn: 0,
      wobble: 0,
      hitFlash: 0,
    });
  }
}

function stageDemoScene(kind) {
  // Every demo scene is built from a fixed seed, so the same URL always
  // shows the same game at its best.
  world = makeWorld(kind === 'wave' ? 777 : kind === 'over' ? 4242 : 20261202);
  if (kind === 'title') {
    mode = 'title';
    seedAmbientShards(6);
    return;
  }
  if (kind === 'over') {
    world.score = 18320;
    world.wave = 6;
    world.kills = 87;
    world.coresCollected = 64;
    world.bestCombo = 5;
    world.combo = 5;
    world.lastDeathCause = 'rammed by a dart shard';
    world.player.hull = 0;
    seedAmbientShards(5);
    mode = 'over';
    return;
  }
  if (kind === 'boss') {
    // v3: the climax shot — wave 5, the VOID MAW mid-fight, already hurt.
    world.demo = true;
    world.wave = 5;
    world.bossWave = true;
    world.score = 24100;
    world.kills = 63;
    world.coresCollected = 47;
    world.combo = 4;
    world.comboSteps = world.combo * CONFIG.combo.coreSteps;
    world.comboTimer = 3.2;
    world.bestCombo = 4;
    world.player.hull = 2;
    world.player.x = CONFIG.width / 2;
    world.player.y = CONFIG.height - 150;
    world.waveState = 'fighting';
    world.enemies.push({
      id: 3000,
      kind: 'boss',
      x: CONFIG.width / 2,
      y: 250,
      vx: 0,
      vy: 0,
      angle: Math.PI / 2,
      radius: CONFIG.enemy.boss.radius,
      hp: 17,
      maxHp: CONFIG.enemy.boss.hp,
      speed: CONFIG.enemy.boss.speed,
      turn: CONFIG.enemy.boss.turn,
      wobble: 0,
      hitFlash: 0,
      spawnTimer: 2.0,
    });
    const escorts = ['dart', 'shardling', 'dart', 'splitter', 'dart', 'shardling', 'dart'];
    escorts.forEach((enemyKind, i) => {
      const angle = (i / escorts.length) * Math.PI * 2 + 0.4;
      world.enemies.push({
        id: 3001 + i,
        kind: enemyKind,
        x: CONFIG.width / 2 + Math.cos(angle) * 300,
        y: 300 + Math.sin(angle) * 150,
        vx: 0,
        vy: 0,
        angle: angle + Math.PI,
        radius: CONFIG.enemy[enemyKind].radius,
        hp: CONFIG.enemy[enemyKind].hp,
        maxHp: CONFIG.enemy[enemyKind].hp,
        speed: CONFIG.enemy[enemyKind].speed,
        turn: CONFIG.enemy[enemyKind].turn,
        wobble: i,
        hitFlash: 0,
      });
    });
    for (let i = 0; i < 8; i++) {
      world.cores.push({
        x: 220 + i * 110,
        y: 480 + ((i * 89) % 160),
        vx: 0,
        vy: 0,
        life: 6,
        phase: i,
      });
    }
    world.burst(640, 250, '#ff2e63', 18);
    world.burst(420, 380, '#ffb020', 10);
    mode = 'playing';
    lastWave = world.wave;
    return;
  }
  // 'play' and 'wave': a live mid-fight scene with the autopilot flying.
  world.demo = true;
  world.wave = kind === 'wave' ? 7 : 3;
  world.score = kind === 'wave' ? 31280 : 12450;
  world.kills = kind === 'wave' ? 74 : 31;
  world.coresCollected = kind === 'wave' ? 58 : 22;
  world.combo = kind === 'wave' ? 4 : 3;
  world.comboSteps = world.combo * CONFIG.combo.coreSteps;
  world.comboTimer = 3.2;
  world.bestCombo = world.combo;
  world.player.hull = kind === 'wave' ? 1 : 3;
  if (kind === 'wave') world.player.aegis = 0;
  world.waveState = 'fighting';
  const kinds = kind === 'wave'
    ? ['brute', 'dart', 'dart', 'splitter', 'dart', 'brute', 'dart', 'splitter', 'dart', 'shardling', 'dart', 'splitter', 'dart', 'brute', 'shardling']
    : ['dart', 'splitter', 'dart', 'dart', 'splitter', 'dart', 'shardling', 'dart', 'dart', 'splitter', 'dart', 'brute', 'shardling', 'dart'];
  kinds.forEach((enemyKind, i) => {
    const angle = (i / kinds.length) * Math.PI * 2;
    // Two rings plus a few near the corners so the frame fills edge to edge.
    const radius = i % 4 === 3 ? 480 : 190 + (i % 3) * 110;
    world.enemies.push({
      id: 2000 + i,
      kind: enemyKind,
      x: CONFIG.width / 2 + Math.cos(angle) * radius,
      y: CONFIG.height / 2 + Math.sin(angle) * radius * 0.62,
      vx: 0,
      vy: 0,
      angle: angle + Math.PI,
      radius: CONFIG.enemy[enemyKind].radius,
      hp: CONFIG.enemy[enemyKind].hp,
      maxHp: CONFIG.enemy[enemyKind].hp,
      speed: CONFIG.enemy[enemyKind].speed,
      turn: CONFIG.enemy[enemyKind].turn,
      wobble: i,
      hitFlash: 0,
    });
  });
  for (let i = 0; i < 10; i++) {
    world.cores.push({
      x: 180 + i * 105,
      y: 170 + ((i * 97) % 380),
      vx: 0,
      vy: 0,
      life: 6,
      phase: i,
    });
  }
  world.burst(880, 260, '#ff9f43', 14);
  world.burst(420, 430, '#ff5d73', 10);
  mode = 'playing';
  lastWave = world.wave;
}

// The autopilot flies demo scenes so a screenshot always catches the game
// mid-action, bullets out and cores on the table.
function autopilot(dt) {
  const p = world.player;
  const t = world.time;
  const cx = CONFIG.width / 2 + Math.cos(t * 0.45) * 180;
  const cy = CONFIG.height / 2 + Math.sin(t * 0.6) * 110;
  const move = { x: (cx - p.x) / 160, y: (cy - p.y) / 160 };
  const len = Math.hypot(move.x, move.y) || 1;
  move.x /= len;
  move.y /= len;
  let aimX = p.x;
  let aimY = p.y - 100;
  let nearest = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearest) {
      nearest = d;
      aimX = e.x;
      aimY = e.y;
    }
  }
  return { move, aimX, aimY, firing: world.enemies.length > 0 };
}

function tick(dt) {
  if (demo === 'play' || demo === 'wave' || demo === 'boss') {
    const auto = autopilot(dt);
    const alive = world.update(dt, auto.move, auto.aimX, auto.aimY, auto.firing, sounds);
    if (!alive) world.player.hull = demo === 'wave' ? 1 : 3;
    // Keep the scene populated: a fresh dart drifts in when the fight thins.
    if (world.enemies.length < 6 && world.waveState === 'fighting') {
      world.spawnQueue.push('dart');
      world.waveState = 'spawning';
      world.spawnTimer = 0.1;
    }
    if (world.waveState === 'between') {
      world.waveState = 'fighting';
    }
    return;
  }
  if (mode === 'title') {
    world.time += dt;
    for (const e of world.enemies) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x > CONFIG.width + 60) e.x = -60;
      if (e.y > CONFIG.height + 60) e.y = -60;
    }
    if (input.wasPressed('enter') || input.wasPressed('click')) startGame();
    return;
  }
  if (mode === 'playing') {
    if (input.wasPressed('p') || input.wasPressed('escape')) {
      mode = 'paused';
      return;
    }
    if (world.wave > lastWave) {
      lastWave = world.wave;
      // v3: boss waves get their own banner.
      showBanner(world.bossWave ? `BOSS WAVE ${world.wave}` : `WAVE ${world.wave}`, 1.6);
    }
    const move = input.axis();
    const alive = world.update(dt, move, input.mouseX, input.mouseY, input.firing, sounds);
    if (!alive) endGame();
    return;
  }
  if (mode === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('escape') || input.wasPressed('click')) mode = 'playing';
    return;
  }
  if (mode === 'over') {
    world.time += dt;
    if (input.wasPressed('r') || input.wasPressed('enter') || input.wasPressed('click')) startGame();
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  tick(dt);
  const activeBanner = banner && world.time < bannerUntil ? banner : '';
  if (mode === 'title') {
    renderer.draw(world, 'title', '');
    renderer.drawTitle(world, best);
  } else if (mode === 'over') {
    renderer.draw(world, 'over', '');
    renderer.drawGameOver(world, best);
  } else if (mode === 'paused') {
    renderer.draw(world, 'playing', 'PAUSED');
  } else {
    renderer.draw(world, 'playing', activeBanner);
  }
  input.endFrame();
  if (demo && !readyMarked) {
    readyMarked = true;
    document.title = 'READY';
  }
  requestAnimationFrame(frame);
}

if (demo === 'title' || demo === 'play' || demo === 'wave' || demo === 'boss' || demo === 'over') {
  stageDemoScene(demo);
} else {
  seedAmbientShards(6);
}
// Test hook for headless checks: read-only state, no gameplay effect.
window.__vh = {
  mode: () => mode,
  world: () => world,
  start: () => startGame(),
};
requestAnimationFrame(frame);
