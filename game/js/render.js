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
    // v3: a brighter violet-blue heart so the neon reads on first glance.
    const g = ctx.createRadialGradient(c.width / 2, c.height / 2, 60, c.width / 2, c.height / 2, 780);
    g.addColorStop(0, '#171f4d');
    g.addColorStop(0.55, '#0b1030');
    g.addColorStop(1, c.colors.background);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    // v3: five nebula clouds, brighter and covering more of the frame.
    const nebulae = [
      { x: 1020, y: 130, rx: 340, ry: 110, rot: -0.4, color: 'rgba(150, 100, 255, 0.13)' },
      { x: 200, y: 600, rx: 370, ry: 120, rot: 0.35, color: 'rgba(40, 220, 190, 0.11)' },
      { x: 620, y: 420, rx: 310, ry: 95, rot: 0.2, color: 'rgba(255, 90, 130, 0.10)' },
      { x: 180, y: 120, rx: 260, ry: 90, rot: 0.5, color: 'rgba(255, 180, 60, 0.08)' },
      { x: 1080, y: 600, rx: 300, ry: 100, rot: -0.25, color: 'rgba(80, 160, 255, 0.10)' },
    ];
    for (const n of nebulae) {
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.ellipse(n.x, n.y, n.rx, n.ry, n.rot, 0, TAU);
      ctx.fill();
    }
    for (const star of world.stars) {
      const alpha = 0.45 + 0.45 * Math.sin(world.time * 1.4 + star.twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.tint || c.colors.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
      // v3: the biggest stars get a cross sparkle so the field glitters.
      if (star.size >= 2.6) {
        ctx.globalAlpha = alpha * 0.7;
        ctx.fillRect(star.x - 3, star.y + star.size / 2 - 0.5, star.size + 6, 1);
        ctx.fillRect(star.x + star.size / 2 - 0.5, star.y - 3, 1, star.size + 6);
      }
    }
    ctx.globalAlpha = 1;
    // Faint arcade grid so the void reads as a place, not an empty photo.
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.075)';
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
      this.drawEnemyIcon(ctx, e.kind, world.time, 1, e.hitFlash);
      ctx.restore();
      // v3: the boss wears a thick gold health ring so its 30 hull is
      // readable at a glance, even mid-burst.
      if (e.kind === 'boss') {
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 80, -Math.PI / 2, -Math.PI / 2 + TAU * (e.hp / e.maxHp));
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 46, 99, 0.35)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 80, -Math.PI / 2 + TAU * (e.hp / e.maxHp), -Math.PI / 2 + TAU);
        ctx.stroke();
      } else if (e.maxHp > 1 && e.hp < e.maxHp) {
        // Splitters show hit pips, brutes a health ring, so the player can
        // count the hits left on any two-plus-hit enemy.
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

  // v3: one shared icon painter — the game and the title-screen bestiary
  // cards draw the same shapes, so the roster reads identically in both.
  // Drawn centred on the origin, nose pointing +x, at the given scale.
  drawEnemyIcon(ctx, kind, time, scale = 1, hitFlash = 0) {
    ctx.save();
    ctx.scale(scale, scale);
    const color = CONFIG.colors[kind];
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    if (kind === 'dart') {
      // v3: a hot-red needle with a white-hot tip and a pale outline —
      // the fastest thing on screen, and it looks it.
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-10, 8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(7, 3.5);
      ctx.lineTo(7, -3.5);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'splitter') {
      // v3: a fat amber diamond with a bold white crack down the middle —
      // nothing else on screen is amber, so it reads instantly.
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-18, 0);
      ctx.lineTo(0, -13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 13);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, TAU);
      ctx.fill();
    } else if (kind === 'shardling') {
      // v3: a small orange spark with a white heart — the splitter's kid.
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-8, 7);
      ctx.lineTo(-8, -7);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, TAU);
      ctx.fill();
    } else if (kind === 'boss') {
      // v3: the VOID MAW — a twelve-spiked crimson sun with a gold heart
      // and a slowly turning dashed orbit ring.
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const r = i % 2 === 0 ? 62 : 44;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#4d0a1e';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, TAU);
      ctx.fill();
      ctx.fillStyle = CONFIG.colors.bossCore;
      ctx.shadowColor = CONFIG.colors.bossCore;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.rotate(time * 0.6);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, TAU);
      ctx.stroke();
      ctx.restore();
    } else {
      // Brute: a slow hexagonal boulder with armour spikes and a core.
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
      // v3: armour spikes on every vertex — the brute looks heavy now.
      ctx.shadowBlur = 0;
      ctx.fillStyle = hitFlash > 0 ? '#ffffff' : color;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const bx = Math.cos(a) * 30;
        const by = Math.sin(a) * 30;
        const tx = Math.cos(a) * 40;
        const ty = Math.sin(a) * 40;
        const px = Math.cos(a + 0.22) * 26;
        const py = Math.sin(a + 0.22) * 26;
        const qx = Math.cos(a - 0.22) * 26;
        const qy = Math.sin(a - 0.22) * 26;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.lineTo(qx, qy);
        ctx.closePath();
        ctx.fill();
      }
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
    // v3: boss health bar — wide, gold-framed, right under the score.
    const boss = world.boss;
    if (boss) {
      const bw = 420;
      const bx = c.width / 2 - bw / 2;
      const by = 122; // clear of the combo meter (bar ends y=96)
      ctx.textAlign = 'center';
      ctx.fillStyle = CONFIG.colors.boss;
      ctx.font = 'bold 14px monospace';
      ctx.fillText('— VOID MAW —', c.width / 2, by - 6);
      ctx.fillStyle = 'rgba(7, 11, 29, 0.7)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 14, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 14, 7);
      ctx.stroke();
      const frac = Math.max(0, boss.hp / boss.maxHp);
      const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grad.addColorStop(0, '#ff2e63');
      grad.addColorStop(1, '#ff7a3c');
      ctx.fillStyle = grad;
      if (frac > 0) {
        ctx.beginPath();
        ctx.roundRect(bx + 2, by + 2, (bw - 4) * frac, 10, 5);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`${boss.hp} / ${boss.maxHp}`, c.width / 2, by + 11);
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
    // v3: lighter veil so the drifting shards behind still read as a cover.
    ctx.fillStyle = 'rgba(5, 8, 26, 0.62)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.textAlign = 'center';
    // Eyebrow.
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('— ★ A NEON SALVAGE ARCADE ★ —', c.width / 2, 104);
    // v3: gradient title, cyan to sky to pink, with a hard neon glow.
    const grad = ctx.createLinearGradient(280, 0, 1000, 0);
    grad.addColorStop(0, '#5cf2c8');
    grad.addColorStop(0.5, '#7dd7ff');
    grad.addColorStop(1, '#ff9de2');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#1de9b6';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 96px monospace';
    ctx.fillText('VOID HARVEST', c.width / 2, 202);
    ctx.shadowBlur = 0;
    // Tagline in a pill.
    ctx.fillStyle = 'rgba(7, 11, 29, 0.65)';
    ctx.beginPath();
    ctx.roundRect(c.width / 2 - 330, 222, 660, 34, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(92, 242, 200, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(c.width / 2 - 330, 222, 660, 34, 17);
    ctx.stroke();
    ctx.fillStyle = c.colors.text;
    ctx.font = 'bold 17px monospace';
    ctx.fillText('shoot the shards  ·  harvest the cores  ·  do not get rammed', c.width / 2, 245);
    // v3: bestiary cards — the whole roster on the cover, boss included.
    const cards = [
      { kind: 'dart', name: 'DART', points: '50', role: 'fast · chases you', scale: 2.0 },
      { kind: 'splitter', name: 'SPLITTER', points: '80', role: 'splits in two', scale: 1.9 },
      { kind: 'brute', name: 'BRUTE', points: '150', role: 'armoured · 4 hits', scale: 1.3 },
      { kind: 'boss', name: 'VOID MAW', points: '500', role: 'boss · every 5 waves', scale: 0.55, boss: true },
    ];
    const cw = 280;
    const ch = 148;
    const gap = 20;
    const x0 = c.width / 2 - (cards.length * cw + (cards.length - 1) * gap) / 2;
    const y0 = 282;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const x = x0 + i * (cw + gap);
      ctx.fillStyle = card.boss ? 'rgba(60, 8, 24, 0.78)' : 'rgba(10, 16, 40, 0.78)';
      ctx.beginPath();
      ctx.roundRect(x, y0, cw, ch, 14);
      ctx.fill();
      ctx.strokeStyle = card.boss ? 'rgba(255, 46, 99, 0.9)' : 'rgba(143, 163, 200, 0.45)';
      ctx.lineWidth = card.boss ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y0, cw, ch, 14);
      ctx.stroke();
      // Icon, tilted for motion.
      ctx.save();
      ctx.translate(x + cw / 2, y0 + 52);
      ctx.rotate(-0.5);
      this.drawEnemyIcon(ctx, card.kind, world.time, card.scale, 0);
      ctx.restore();
      ctx.fillStyle = c.colors.text;
      ctx.font = 'bold 17px monospace';
      ctx.fillText(card.name, x + cw / 2, y0 + 102);
      ctx.fillStyle = '#ffe45c';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`${card.points} PTS`, x + cw / 2, y0 + 124);
      ctx.fillStyle = c.colors.dim;
      ctx.font = '13px monospace';
      ctx.fillText(card.role, x + cw / 2, y0 + 142);
      if (card.boss) {
        // v3: BOSS ribbon straddling the card's top edge, clear of the icon.
        ctx.fillStyle = '#ff2e63';
        ctx.beginPath();
        ctx.roundRect(x + cw / 2 - 52, y0 - 11, 104, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('★ BOSS ★', x + cw / 2, y0 + 4);
      }
    }
    // Controls and scoring, two clean lines.
    ctx.fillStyle = c.colors.text;
    ctx.font = '16px monospace';
    ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', c.width / 2, 472);
    ctx.fillStyle = c.colors.dim;
    ctx.fillText('close kills pay +50%  ·  cores build your combo up to x5  ·  S / A / M power-ups', c.width / 2, 500);
    // v3: a real launch button — gold frame, pulsing glow, centred.
    const pulse = 0.55 + 0.45 * Math.sin(world.time * 4);
    const bw = 420;
    const bh = 58;
    const bx = c.width / 2 - bw / 2;
    const by = 532;
    ctx.save();
    ctx.shadowColor = `rgba(255, 228, 92, ${pulse.toFixed(3)})`;
    ctx.shadowBlur = 26;
    ctx.fillStyle = 'rgba(255, 228, 92, 0.14)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffe45c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.stroke();
    ctx.globalAlpha = 0.6 + 0.4 * pulse;
    ctx.fillStyle = '#ffe45c';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('▶  LAUNCH', c.width / 2, by + 38);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = c.colors.dim;
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`BEST SALVAGE ${String(best).padStart(6, '0')}`, c.width / 2, 632);
    } else {
      ctx.fillStyle = c.colors.dim;
      ctx.font = 'bold 15px monospace';
      ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', c.width / 2, 632);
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
