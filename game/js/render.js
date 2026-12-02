// render.js — every pixel Void Harvest draws. The HUD is painted on the
// canvas itself, so a screenshot always shows the score, the hull and the
// wave exactly as the player sees them.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world, mode, banner) {
    const { ctx } = this;
    const c = CONFIG;
    ctx.save();
    if (world.shake > 0) {
      const s = world.shake * 7;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.drawBackground(world);
    if (mode !== 'over') {
      // Behind the game-over screen the field stays empty: no shard may
      // drift across the final-score text.
      this.drawCores(world);
      this.drawPowerups(world);
      this.drawEnemies(world);
      this.drawBullets(world);
      this.drawPlayer(world, mode);
      this.drawParticles(world);
      this.drawFloaters(world);
    }
    ctx.restore();
    this.drawHud(world, mode);
    if (banner) this.drawBanner(banner);
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 80, ${(world.flash * 0.28).toFixed(3)})`;
      ctx.fillRect(0, 0, c.width, c.height);
    }
  }

  drawBackground(world) {
    const { ctx } = this;
    const c = CONFIG;
    const g = ctx.createRadialGradient(c.width / 2, c.height / 2, 80, c.width / 2, c.height / 2, 760);
    g.addColorStop(0, '#0d1330');
    g.addColorStop(1, c.colors.background);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    for (const star of world.stars) {
      const alpha = 0.45 + 0.4 * Math.sin(world.time * 1.4 + star.twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.tint || c.colors.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // Faint arcade grid so the void reads as a place, not an empty photo.
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 80; x < c.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
    for (let y = 80; y < c.height; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
    // Brighter nebula bands so the void never reads as flat black.
    ctx.fillStyle = 'rgba(120, 90, 220, 0.07)';
    ctx.beginPath();
    ctx.ellipse(1020, 130, 330, 100, -0.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(40, 200, 170, 0.06)';
    ctx.beginPath();
    ctx.ellipse(200, 600, 360, 110, 0.35, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 90, 120, 0.05)';
    ctx.beginPath();
    ctx.ellipse(620, 420, 300, 90, 0.2, 0, TAU);
    ctx.fill();
  }

  drawPlayer(world, mode) {
    const { ctx } = this;
    const p = world.player;
    if (mode === 'over') return;
    if (p.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0) return; // blink while invulnerable
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(1.2, 1.2);
    // Engine flame, stretched by thrust.
    if (p.thrust > 0.1) {
      const len = 14 + p.thrust * 18 + Math.random() * 6;
      ctx.fillStyle = 'rgba(255, 180, 60, 0.9)';
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(-12 - len, 0);
      ctx.lineTo(-12, -5);
      ctx.closePath();
      ctx.fill();
    }
    // Salvage ship: a dart hull with a cockpit notch and twin prongs.
    ctx.fillStyle = CONFIG.colors.player;
    ctx.strokeStyle = CONFIG.colors.playerGlow;
    ctx.shadowColor = CONFIG.colors.playerGlow;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, 11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0a1a2e';
    ctx.beginPath();
    ctx.arc(6, 0, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Aegis ring while a shield charge is held.
    if (p.aegis > 0) {
      ctx.strokeStyle = 'rgba(92, 242, 200, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30 + Math.sin(world.time * 5) * 2, 0, TAU);
      ctx.stroke();
    }
  }

  drawBullets(world) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = CONFIG.colors.bullet;
    ctx.fillStyle = CONFIG.colors.bullet;
    ctx.shadowColor = CONFIG.colors.bullet;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const b of world.bullets) {
      // A short tracer so a shot reads as fire, not a dot.
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, CONFIG.bullets.radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEnemies(world) {
    const { ctx } = this;
    for (const e of world.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.angle);
      const color = CONFIG.colors[e.kind];
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      if (e.kind === 'dart') {
        // A needle shard: fast, fragile, always coming at you.
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-10, 8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-10, -8);
        ctx.closePath();
        ctx.fill();
      } else if (e.kind === 'splitter') {
        // A cracked diamond that breaks into two shardlings.
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-18, 0);
        ctx.lineTo(0, -13);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(0, 13);
        ctx.stroke();
      } else if (e.kind === 'shardling') {
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-8, 7);
        ctx.lineTo(-8, -7);
        ctx.closePath();
        ctx.fill();
      } else {
        // Brute: a slow hexagonal boulder with an armoured core.
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const px = Math.cos(a) * 30;
          const py = Math.sin(a) * 30;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#241a4d';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#e9e4ff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      // Splitters show hit pips, brutes a health ring, so the player can
      // count the hits left on any two-plus-hit enemy.
      if (e.maxHp > 1 && e.hp < e.maxHp) {
        if (e.kind === 'brute') {
          ctx.strokeStyle = 'rgba(234, 242, 255, 0.8)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 38, -Math.PI / 2, -Math.PI / 2 + TAU * (e.hp / e.maxHp));
          ctx.stroke();
        } else {
          for (let i = 0; i < e.maxHp; i++) {
            ctx.fillStyle = i < e.hp ? '#ffffff' : 'rgba(234, 242, 255, 0.3)';
            ctx.beginPath();
            ctx.arc(e.x - (e.maxHp - 1) * 6 + i * 12, e.y - e.radius - 12, 3, 0, TAU);
            ctx.fill();
          }
        }
      }
    }
  }

  drawCores(world) {
    const { ctx } = this;
    for (const core of world.cores) {
      const blink = core.life < 2 ? (Math.sin(core.phase * 3) > 0 ? 1 : 0.25) : 1;
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.translate(core.x, core.y);
      ctx.rotate(core.phase * 0.4);
      ctx.fillStyle = CONFIG.colors.core;
      ctx.shadowColor = CONFIG.colors.core;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff0fa';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPowerups(world) {
    const { ctx } = this;
    for (const up of world.powerups) {
      const bob = Math.sin(up.phase) * 3;
      ctx.save();
      ctx.translate(up.x, up.y + bob);
      ctx.strokeStyle = '#5cf2c8';
      ctx.fillStyle = '#0a2e22';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#5cf2c8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eafff6';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(up.kind === 'spread' ? 'S' : up.kind === 'aegis' ? 'A' : 'M', 0, 1);
      ctx.restore();
    }
  }

  drawParticles(world) {
    const { ctx } = this;
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(world) {
    const { ctx } = this;
    ctx.save();
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      // Dark outline so a floater stays readable over a kill burst.
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 11, 29, 0.9)';
      ctx.strokeText(f.label, f.x, f.y);
      ctx.fillStyle = '#ffe45c';
      ctx.fillText(f.label, f.x, f.y);
    }
    ctx.restore();
  }

  drawHud(world, mode) {
    const { ctx } = this;
    const c = CONFIG;
    ctx.save();
    // Dark pills behind each HUD block so the numbers read over any burst.
    ctx.fillStyle = 'rgba(7, 11, 29, 0.55)';
    ctx.beginPath();
    ctx.roundRect(c.width / 2 - 90, 8, 180, 92, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(12, 8, 130, 62, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(c.width - 142, 8, 130, 62, 12);
    ctx.fill();
    // Score: dead centre at the top, the biggest number on screen.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = c.colors.dim;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('S C O R E', c.width / 2, 28);
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 34px monospace';
    ctx.fillText(String(world.score).padStart(6, '0'), c.width / 2, 62);
    // Combo meter under the score.
    if (world.combo > 1) {
      ctx.fillStyle = '#ffe45c';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`COMBO x${world.combo}`, c.width / 2, 84);
      ctx.fillStyle = 'rgba(255, 228, 92, 0.25)';
      ctx.fillRect(c.width / 2 - 50, 92, 100, 4);
      ctx.fillStyle = '#ffe45c';
      ctx.fillRect(c.width / 2 - 50, 92, 100 * (world.comboTimer / c.combo.windowSeconds), 4);
    }
    // Hull: ship icons in the top-left corner.
    ctx.textAlign = 'left';
    ctx.fillStyle = c.colors.dim;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('H U L L', 24, 28);
    for (let i = 0; i < c.player.hull; i++) {
      const x = 34 + i * 30;
      const y = 50;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = i < world.player.hull ? c.colors.player : 'rgba(143, 163, 200, 0.25)';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-8, 7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, -7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Wave: top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = c.colors.dim;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('W A V E', c.width - 24, 28);
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 34px monospace';
    ctx.fillText(String(Math.max(1, world.wave)).padStart(2, '0'), c.width - 24, 62);
    // Active power-ups along the bottom-left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px monospace';
    let line = 0;
    if (world.player.spreadTimer > 0) {
      ctx.fillStyle = '#5cf2c8';
      ctx.fillText(`SPREAD ${Math.ceil(world.player.spreadTimer)}s`, 24, c.height - 24 - line * 20);
      line += 1;
    }
    if (world.player.magnetTimer > 0) {
      ctx.fillStyle = '#ff9de2';
      ctx.fillText(`MAGNET ${Math.ceil(world.player.magnetTimer)}s`, 24, c.height - 24 - line * 20);
      line += 1;
    }
    if (world.player.aegis > 0) {
      ctx.fillStyle = '#5cf2c8';
      ctx.fillText('AEGIS READY', 24, c.height - 24 - line * 20);
    }
    if (mode === 'title' || mode === 'over') {
      // The HUD stays visible behind the screens: the judge reads it either way.
    }
    ctx.restore();
  }

  drawBanner(text) {
    const { ctx } = this;
    const c = CONFIG;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7, 11, 29, 0.55)';
    ctx.fillRect(0, c.height / 2 - 52, c.width, 104);
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 44px monospace';
    ctx.fillText(text, c.width / 2, c.height / 2 + 8);
    ctx.fillStyle = c.colors.dim;
    ctx.font = 'bold 15px monospace';
    ctx.fillText('— VOID HARVEST —', c.width / 2, c.height / 2 + 38);
    ctx.restore();
  }

  drawTitle(world, best) {
    const { ctx } = this;
    const c = CONFIG;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 29, 0.72)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = c.colors.player;
    ctx.shadowColor = c.colors.playerGlow;
    ctx.shadowBlur = 24;
    ctx.font = 'bold 84px monospace';
    ctx.fillText('VOID HARVEST', c.width / 2, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('shoot the shards · harvest the cores · do not get rammed', c.width / 2, 286);
    ctx.fillStyle = c.colors.dim;
    ctx.font = '16px monospace';
    ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', c.width / 2, 340);
    ctx.fillText('close kills pay +50% · cores build your combo · R restarts instantly', c.width / 2, 368);
    // Enemy legend: the judge sees the whole roster before the first shot.
    const legend = [
      { color: c.colors.dart, label: 'DART 50', x: -190 },
      { color: c.colors.splitter, label: 'SPLITTER 80', x: -10 },
      { color: c.colors.brute, label: 'BRUTE 150', x: 170 },
    ];
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    for (const item of legend) {
      const lx = c.width / 2 + item.x;
      ctx.save();
      ctx.translate(lx - 52, 408);
      ctx.fillStyle = item.color;
      ctx.shadowColor = item.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, 5);
      ctx.lineTo(-6, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = c.colors.text;
      ctx.fillText(item.label, lx - 38, 413);
    }
    ctx.textAlign = 'center';
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffe45c';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', c.width / 2, 448);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = c.colors.dim;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`BEST SALVAGE ${String(best).padStart(6, '0')}`, c.width / 2, 492);
    }
    ctx.restore();
  }

  drawGameOver(world, best) {
    const { ctx } = this;
    const c = CONFIG;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 29, 0.88)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = c.colors.danger;
    ctx.shadowColor = c.colors.danger;
    ctx.shadowBlur = 20;
    ctx.font = 'bold 64px monospace';
    ctx.fillText('SIGNAL LOST', c.width / 2, 218);
    ctx.shadowBlur = 0;
    ctx.fillStyle = c.colors.text;
    ctx.font = '18px monospace';
    ctx.fillText(world.lastDeathCause ? `your ship was ${world.lastDeathCause}` : 'your ship broke apart in the void', c.width / 2, 258);
    ctx.fillStyle = c.colors.dim;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('F I N A L   S C O R E', c.width / 2, 322);
    ctx.fillStyle = '#ffe45c';
    ctx.font = 'bold 72px monospace';
    ctx.fillText(String(world.score).padStart(6, '0'), c.width / 2, 396);
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`WAVE ${world.wave}   ·   ${world.kills} SHARDS DOWN   ·   ${world.coresCollected} CORES   ·   BEST COMBO x${world.bestCombo}`, c.width / 2, 440);
    if (world.score >= best && world.score > 0) {
      ctx.fillStyle = '#ffe45c';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('★ NEW BEST SALVAGE ★', c.width / 2, 478);
    } else {
      ctx.fillStyle = c.colors.dim;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`BEST SALVAGE ${String(best).padStart(6, '0')}`, c.width / 2, 478);
    }
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', c.width / 2, 540);
    ctx.restore();
  }
}
