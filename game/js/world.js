// world.js — the whole simulation: the ship, the shardmites, the cores, the
// power-ups, the waves and the score. It knows nothing about drawing or input
// devices; main.js feeds it an axis, an aim point and a fire flag each tick.

import { CONFIG } from './config.js';
import { angleTo, clamp, distance, mulberry32, pick, range } from './random.js';

let nextId = 1;

export class World {
  constructor(seed) {
    this.rng = mulberry32(seed);
    this.reset();
  }

  reset() {
    const c = CONFIG;
    this.time = 0;
    this.score = 0;
    this.kills = 0;
    this.coresCollected = 0;
    this.wave = 0;
    this.waveState = 'between'; // 'between' | 'spawning' | 'fighting'
    this.waveTimer = 1.2;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.combo = 1;
    this.comboSteps = 0;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.shake = 0;
    this.flash = 0;
    this.lastDeathCause = '';
    this.player = {
      x: c.width / 2,
      y: c.height / 2 + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      hull: c.player.hull,
      fireTimer: 0,
      invulnerable: 0,
      spreadTimer: 0,
      aegis: 0,
      magnetTimer: 0,
      thrust: 0,
    };
    this.bullets = [];
    this.enemies = [];
    this.cores = [];
    this.powerups = [];
    this.particles = [];
    this.floaters = [];
    this.demo = false;
    this.stars = [];
    const starTints = ['#cdd7ff', '#cdd7ff', '#cdd7ff', '#ffd9ec', '#c9fff0', '#ffe9a8'];
    for (let i = 0; i < 170; i++) {
      this.stars.push({
        x: this.rng() * c.width,
        y: this.rng() * c.height,
        size: range(this.rng, 0.6, 2.8),
        twinkle: range(this.rng, 0, Math.PI * 2),
        tint: starTints[(this.rng() * starTints.length) | 0],
      });
    }
  }

  startWave() {
    this.wave += 1;
    this.waveState = 'spawning';
    const budget = CONFIG.waves.baseBudget + CONFIG.waves.perWave * (this.wave - 1);
    this.spawnQueue = this.buildWave(budget);
    this.spawnTimer = 0.4;
    this.waveTimer = 0;
  }

  buildWave(budget) {
    const queue = [];
    let left = budget;
    while (left > 0) {
      if (this.wave >= 3 && left >= 4 && this.rng() < 0.22) {
        queue.push('brute');
        left -= 4;
      } else if (this.wave >= 2 && left >= 2 && this.rng() < 0.45) {
        queue.push('splitter');
        left -= 2;
      } else {
        queue.push('dart');
        left -= 1;
      }
    }
    // Shuffle so the wave never opens with the same shape twice.
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    return queue;
  }

  spawnEnemy(kind) {
    const c = CONFIG;
    const spec = c.enemy[kind];
    const edge = Math.floor(this.rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = this.rng() * c.width; y = -40; } // top
    else if (edge === 1) { x = c.width + 40; y = this.rng() * c.height; } // right
    else if (edge === 2) { x = this.rng() * c.width; y = c.height + 40; } // bottom
    else { x = -40; y = this.rng() * c.height; } // left
    this.enemies.push({
      id: nextId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: angleTo(x, y, this.player.x, this.player.y),
      radius: spec.radius,
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed * range(this.rng, 0.85, 1.15),
      turn: spec.turn,
      wobble: range(this.rng, 0, Math.PI * 2),
      hitFlash: 0,
    });
  }

  update(dt, move, aimX, aimY, firing, sounds) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    this.updatePlayer(dt, move, aimX, aimY, firing, sounds);
    this.updateWaves(dt, sounds);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateCores(dt);
    this.updatePowerups(dt);
    this.updateParticles(dt);
    this.updateFloaters(dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && this.combo > 1) this.setCombo(1);
    }
    return this.player.hull > 0;
  }

  updatePlayer(dt, move, aimX, aimY, firing, sounds) {
    const c = CONFIG;
    const p = this.player;
    p.vx += move.x * c.player.accel * dt;
    p.vy += move.y * c.player.accel * dt;
    const drag = Math.exp(-c.player.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > c.player.maxSpeed) {
      p.vx = (p.vx / speed) * c.player.maxSpeed;
      p.vy = (p.vy / speed) * c.player.maxSpeed;
    }
    p.x = clamp(p.x + p.vx * dt, 24, c.width - 24);
    p.y = clamp(p.y + p.vy * dt, 24, c.height - 24);
    p.angle = angleTo(p.x, p.y, aimX, aimY);
    p.thrust = Math.min(1, speed / c.player.maxSpeed);
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.spreadTimer > 0) p.spreadTimer -= dt;
    if (p.magnetTimer > 0) p.magnetTimer -= dt;
    p.fireTimer -= dt;
    if (firing && p.fireTimer <= 0) {
      p.fireTimer = c.player.fireCooldown;
      this.fireBullets(sounds);
    }
  }

  fireBullets(sounds) {
    const c = CONFIG;
    const p = this.player;
    const angles = p.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
    for (const offset of angles) {
      const a = p.angle + offset;
      this.bullets.push({
        x: p.x + Math.cos(a) * (CONFIG.player.radius + 8),
        y: p.y + Math.sin(a) * (CONFIG.player.radius + 8),
        vx: Math.cos(a) * c.player.bulletSpeed + p.vx * 0.3,
        vy: Math.sin(a) * c.player.bulletSpeed + p.vy * 0.3,
        life: c.bullets.life,
      });
    }
    sounds.shoot();
  }

  updateWaves(dt, sounds) {
    if (this.waveState === 'between') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.startWave();
        sounds.waveHorn();
      }
      return;
    }
    if (this.waveState === 'spawning') {
      this.spawnTimer -= dt;
      if (this.spawnQueue.length > 0 && this.spawnTimer <= 0 && this.enemies.length < CONFIG.waves.maxAlive) {
        this.spawnEnemy(this.spawnQueue.shift());
        this.spawnTimer = CONFIG.waves.spawnInterval;
      }
      if (this.spawnQueue.length === 0) this.waveState = 'fighting';
      return;
    }
    if (this.waveState === 'fighting' && this.enemies.length === 0) {
      this.waveState = 'between';
      this.waveTimer = CONFIG.waves.betweenSeconds;
      this.addScore(100 * this.wave, this.player.x, this.player.y - 60, `WAVE ${this.wave} CLEAR +${100 * this.wave}`);
    }
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      const spec = CONFIG.enemy[e.kind];
      const want = angleTo(e.x, e.y, p.x, p.y);
      let diff = want - e.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.angle += clamp(diff, -spec.turn * dt, spec.turn * dt);
      e.wobble += dt * 3;
      const wobble = e.kind === 'dart' ? Math.sin(e.wobble) * 0.5 : 0;
      e.vx = Math.cos(e.angle + wobble) * e.speed;
      e.vy = Math.sin(e.angle + wobble) * e.speed;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      // A shard that drifts off the far edge wraps back in from a new edge.
      if (e.x < -70 || e.x > CONFIG.width + 70 || e.y < -70 || e.y > CONFIG.height + 70) {
        const edge = Math.floor(this.rng() * 4);
        if (edge === 0) { e.x = this.rng() * CONFIG.width; e.y = -50; }
        else if (edge === 1) { e.x = CONFIG.width + 50; e.y = this.rng() * CONFIG.height; }
        else if (edge === 2) { e.x = this.rng() * CONFIG.width; e.y = CONFIG.height + 50; }
        else { e.x = -50; e.y = this.rng() * CONFIG.height; }
      }
      if (p.invulnerable <= 0 && distance(e.x, e.y, p.x, p.y) < e.radius + CONFIG.player.radius - 2) {
        this.hurtPlayer(e.kind, e.x, e.y);
        this.killEnemy(e, false);
      }
    }
    // Shards never stack on one point: overlapping pairs push apart, so the
    // fight rings the ship instead of burying it.
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.radius + b.radius;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  updateBullets(dt) {
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        if (distance(b.x, b.y, e.x, e.y) < e.radius + CONFIG.bullets.radius) {
          b.life = 0;
          e.hp -= 1;
          e.hitFlash = 0.12;
          if (e.hp <= 0) this.killEnemy(e, true);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < CONFIG.width + 20 && b.y > -20 && b.y < CONFIG.height + 20);
  }

  killEnemy(e, byBullet) {
    const c = CONFIG;
    this.kills += 1;
    const close = distance(e.x, e.y, this.player.x, this.player.y) < c.points.riskRange;
    let points = c.points[e.kind] * this.combo;
    if (close) points = Math.round(points * (1 + c.points.riskBonus));
    this.addScore(points, e.x, e.y, `+${points}${close ? ' RISKY!' : ''}`);
    this.burst(e.x, e.y, c.colors[e.kind], e.kind === 'brute' ? 26 : 12);
    this.shake = Math.min(0.7, this.shake + (e.kind === 'brute' ? 0.45 : 0.18));
    if (e.kind === 'splitter') {
      for (let i = 0; i < 2; i++) {
        this.enemies.push({
          id: nextId++,
          kind: 'shardling',
          x: e.x + (i === 0 ? -12 : 12),
          y: e.y,
          vx: 0,
          vy: 0,
          angle: this.rng() * Math.PI * 2,
          radius: c.enemy.shardling.radius,
          hp: 1,
          maxHp: 1,
          speed: c.enemy.shardling.speed,
          turn: c.enemy.shardling.turn,
          wobble: this.rng() * Math.PI * 2,
          hitFlash: 0,
        });
      }
    }
    // Cores are the harvest: every kill drops one, brutes drop two.
    this.dropCore(e.x, e.y);
    if (e.kind === 'brute') this.dropCore(e.x + 14, e.y + 10);
    if (byBullet && this.rng() < c.powerups.dropChance) {
      this.dropPowerup(e.x, e.y);
    }
  }

  dropCore(x, y) {
    this.cores.push({
      x,
      y,
      vx: range(this.rng, -50, 50),
      vy: range(this.rng, -50, 50),
      life: CONFIG.cores.lifeSeconds,
      phase: this.rng() * Math.PI * 2,
    });
  }

  dropPowerup(x, y) {
    this.powerups.push({
      x,
      y,
      kind: pick(this.rng, ['spread', 'aegis', 'magnet']),
      life: 9,
      phase: this.rng() * Math.PI * 2,
    });
  }

  updateCores(dt) {
    const p = this.player;
    for (const core of this.cores) {
      core.life -= dt;
      core.phase += dt * 5;
      const d = distance(core.x, core.y, p.x, p.y);
      if (p.magnetTimer > 0 && d < CONFIG.cores.magnetRadius) {
        const a = angleTo(core.x, core.y, p.x, p.y);
        core.vx = Math.cos(a) * CONFIG.cores.pullSpeed;
        core.vy = Math.sin(a) * CONFIG.cores.pullSpeed;
      } else {
        core.vx *= Math.exp(-1.5 * dt);
        core.vy *= Math.exp(-1.5 * dt);
      }
      core.x += core.vx * dt;
      core.y += core.vy * dt;
      if (d < CONFIG.player.radius + CONFIG.cores.radius + 4) {
        core.life = 0;
        this.coresCollected += 1;
        this.addScore(CONFIG.points.core * this.combo, core.x, core.y, `+${CONFIG.points.core * this.combo}`);
        this.stepCombo();
      }
    }
    this.cores = this.cores.filter((core) => core.life > 0);
  }

  updatePowerups(dt) {
    const p = this.player;
    for (const up of this.powerups) {
      up.life -= dt;
      up.phase += dt * 4;
      if (distance(up.x, up.y, p.x, p.y) < CONFIG.player.radius + 14) {
        up.life = 0;
        if (up.kind === 'spread') p.spreadTimer = CONFIG.powerups.spreadSeconds;
        if (up.kind === 'aegis') p.aegis = CONFIG.powerups.aegisHits;
        if (up.kind === 'magnet') p.magnetTimer = CONFIG.powerups.magnetSeconds;
        this.addScore(50, up.x, up.y, up.kind.toUpperCase() + '!');
        this.burst(up.x, up.y, '#5cf2c8', 16);
      }
    }
    this.powerups = this.powerups.filter((up) => up.life > 0);
  }

  stepCombo() {
    this.comboSteps += 1;
    this.comboTimer = CONFIG.combo.windowSeconds;
    const next = 1 + Math.floor(this.comboSteps / CONFIG.combo.coreSteps);
    this.setCombo(Math.min(CONFIG.combo.max, next));
  }

  setCombo(value) {
    if (value > this.bestCombo) this.bestCombo = value;
    if (value !== this.combo) {
      this.combo = value;
      if (value === 1) this.comboSteps = 0;
    }
  }

  hurtPlayer(kind, x, y) {
    const p = this.player;
    if (this.demo) {
      // Demo scenes never end: a ram just sparks, the ship flies on.
      this.burst(p.x, p.y, '#ff5d73', 14);
      return;
    }
    if (p.aegis > 0) {
      p.aegis -= 1;
      p.invulnerable = 1.2;
      this.burst(p.x, p.y, '#5cf2c8', 20);
      this.addScore(0, p.x, p.y - 40, 'AEGIS HELD!');
      this.shake = Math.min(0.7, this.shake + 0.3);
      return;
    }
    p.hull -= 1;
    p.invulnerable = CONFIG.player.invulnerableSeconds;
    this.setCombo(1);
    this.flash = 0.7;
    this.shake = 0.9;
    this.lastDeathCause = kind === 'brute' ? 'crushed by a brute shard' : kind === 'splitter' ? 'shattered by a splitter' : 'rammed by a dart shard';
    this.burst(p.x, p.y, '#ff5d73', 30);
    // Knock the ship away from the impact so the next hit is the player's fault.
    const a = angleTo(x, y, p.x, p.y);
    p.vx = Math.cos(a) * 520;
    p.vy = Math.sin(a) * 520;
  }

  addScore(points, x, y, label) {
    this.score += points;
    if (label) {
      // One readable label per spot: a fresh kill next to a live label adds
      // its points silently instead of printing over it.
      const crowded = this.floaters.some((f) => Math.hypot(f.x - x, f.y - y) < 70);
      if (!crowded) {
        this.floaters.push({ x: x + range(this.rng, -26, 26), y: y + range(this.rng, -8, 8), label, life: 1.1, max: 1.1 });
        if (this.floaters.length > 10) this.floaters.splice(0, this.floaters.length - 10);
      }
    }
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= CONFIG.particles.max) return;
      const a = this.rng() * Math.PI * 2;
      const speed = range(this.rng, 60, 340);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: range(this.rng, 0.3, 0.8),
        max: 0.8,
        size: range(this.rng, 1.5, 4),
        color,
      });
    }
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2 * dt);
      pt.vy *= Math.exp(-2 * dt);
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  updateFloaters(dt) {
    for (const f of this.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }
}
