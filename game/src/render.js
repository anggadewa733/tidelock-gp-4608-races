// Canvas renderer: a lagoon island from above, tarmac with clear
// edges, the tide channel drawn as water (or a pale sandbar when
// the gate is shut), eight karts distinct by colour, spray off the
// flooded shortcut, and a HUD built to read at contact-sheet size:
// LAP, POS, the tide banner, minimap with the channel coloured by
// state, item slot and drift charge.

import { ITEMS, LAPS, TOTAL_RACES } from './config.js';
import { ROAD_HALF, CHANNEL_HALF, WORLD } from './track.js';
import { player, podium } from './state.js';

export const VIEW = { w: 1280, h: 720 };
const particles = [];

export function burst(x, y, color, n = 18, speed = 220) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.6, t: 0, color,
      size: 3 + Math.random() * 6,
    });
  }
}

function path(ctx, pts, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  if (close) ctx.closePath();
}

function strokePath(ctx, pts, width, color, close = true, dash = null) {
  ctx.save();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  path(ctx, pts, close);
  ctx.stroke();
  ctx.restore();
}

function drawSea(ctx, t, harbour = false) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0b5e7a');
  g.addColorStop(1, '#083f5c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Deterministic wavelets so open water never reads as empty fill.
  ctx.save();
  ctx.strokeStyle = 'rgba(127,231,247,0.20)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = ((i * 173) % 1240) + 20 + Math.sin(t * 0.7 + i) * 6;
    const y = ((i * 97) % 680) + 20;
    ctx.beginPath();
    ctx.arc(x, y, 14 + (i % 4) * 5, Math.PI * 1.12, Math.PI * 1.72);
    ctx.stroke();
  }
  ctx.restore();
  if (!harbour) return;
  // Harbour dressing at the edges: sailboats and buoys, so the
  // water around the island is a place, not blank margin.
  for (const [bx, by, flip, sail] of [
    [118, 318, 1, '#ffffff'], [1162, 286, -1, '#ffd23f'],
    [150, 540, 1, '#ff8fa3'], [1136, 528, -1, '#ffffff'],
  ]) {
    ctx.save();
    ctx.translate(bx, by + Math.sin(t * 1.3 + bx) * 4);
    ctx.scale(flip, 1);
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.moveTo(-34, 16); ctx.lineTo(38, 16); ctx.lineTo(24, 34); ctx.lineTo(-22, 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a2c12';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -52); ctx.stroke();
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(3, -50); ctx.lineTo(3, 10); ctx.lineTo(34, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(-3, -42); ctx.lineTo(-3, 10); ctx.lineTo(-26, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (const [bx, by] of [[250, 228], [1030, 214], [238, 606], [1052, 600]]) {
    ctx.save();
    ctx.translate(bx, by + Math.sin(t * 1.7 + bx) * 3);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-11, -3, 22, 6);
    ctx.restore();
  }
}

function drawWorld(ctx, race, cam, t, opts = {}) {
  const track = race.track;
  const scale = opts.scale || 1;
  ctx.save();
  ctx.translate(VIEW.w / 2, opts.cy ?? VIEW.h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-cam.x, -cam.y);
  // Island landmass inside the ring, so the circuit is one place,
  // not a ribbon floating on open water.
  path(ctx, track.samples);
  ctx.fillStyle = '#2f8f57';
  ctx.fill();
  path(ctx, track.samples);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.ellipse(500 + ((i * 331) % 1700), 350 + ((i * 197) % 1200),
      150, 62, i * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Island heart: a lagoon pond, a lighthouse and a grandstand
  // crowd — the handcrafted centre every circuit shares (the ring
  // centre is always at least ~370 units from the tarmac).
  ctx.save();
  ctx.fillStyle = '#eed9a3';
  ctx.beginPath(); ctx.ellipse(1210, 1010, 238, 128, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e90ff';
  ctx.beginPath(); ctx.ellipse(1210, 1010, 214, 108, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(1080 + i * 66, 990 + (i % 2) * 44, 24, Math.PI * 1.1, Math.PI * 1.7);
    ctx.stroke();
  }
  // Lighthouse on the pond's north shore.
  ctx.translate(1438, 872);
  ctx.fillStyle = 'rgba(255,210,63,0.20)';
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.lineTo(210, -168); ctx.lineTo(210, -66);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#f4f6f8' : '#e4572e';
    const wTop = 26 - i * 3, wBot = 29 - i * 3, y = -i * 30;
    ctx.beginPath();
    ctx.moveTo(-wBot, y); ctx.lineTo(wBot, y);
    ctx.lineTo(wTop, y - 30); ctx.lineTo(-wTop, y - 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#22304a';
  ctx.fillRect(-20, -142, 40, 24);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(0, -130, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22304a';
  ctx.beginPath();
  ctx.moveTo(-26, -142); ctx.lineTo(0, -168); ctx.lineTo(26, -142);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Grandstand: striped roof and a dotted crowd south of the pond.
  ctx.save();
  ctx.translate(1120, 1206);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#4361ee';
  ctx.beginPath(); ctx.roundRect(-190, -58, 380, 34, 10); ctx.fill();
  ctx.fillStyle = '#f4f6f8';
  for (let i = 0; i < 6; i++) ctx.fillRect(-190 + i * 64, -58, 32, 34);
  ctx.fillStyle = 'rgba(8,32,48,0.85)';
  ctx.beginPath(); ctx.roundRect(-182, -22, 364, 58, 8); ctx.fill();
  const crowd = ['#ffd23f', '#ef476f', '#06d6a0', '#f4f6f8', '#ff8fa3', '#7fe7f7'];
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = crowd[(i + r * 2) % crowd.length];
      ctx.beginPath();
      ctx.arc(-168 + i * 13.4, -8 + r * 17, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Lagoon shallows around the island, then sand, then grass verge.
  strokePath(ctx, track.samples, ROAD_HALF * 2 + 210, '#1490b3');
  strokePath(ctx, track.samples, ROAD_HALF * 2 + 130, '#eed9a3');
  strokePath(ctx, track.samples, ROAD_HALF * 2 + 56, '#3f9e5f');
  // The tide channel first, under the tarmac joins.
  const ch = track.channel;
  if (race.tide.open) {
    strokePath(ctx, ch, CHANNEL_HALF * 2 + 26, '#eed9a3', false);
    const wg = ctx.createLinearGradient(ch[0].x, ch[0].y, ch[ch.length - 1].x, ch[ch.length - 1].y);
    wg.addColorStop(0, '#1e90ff');
    wg.addColorStop(0.5, '#39c2d7');
    wg.addColorStop(1, '#1e90ff');
    strokePath(ctx, ch, CHANNEL_HALF * 2, wg, false);
    // Foam chevrons racing down the channel: the current is visible.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 2; i < ch.length - 2; i += 4) {
      const p = ch[i], q = ch[i + 1];
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      const slide = ((t * 130 + i * 37) % 60) - 30;
      const x = p.x + Math.cos(a) * slide, y = p.y + Math.sin(a) * slide;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a - 0.7) * 26, y - Math.sin(a - 0.7) * 26);
      ctx.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
      ctx.lineTo(x - Math.cos(a + 0.7) * 26, y - Math.sin(a + 0.7) * 26);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Gate shut: a pale sandbar with darker wet edges, no shortcut.
    strokePath(ctx, ch, CHANNEL_HALF * 2 + 26, '#cbb877', false);
    strokePath(ctx, ch, CHANNEL_HALF * 2, '#e8d9a0', false);
    ctx.save();
    ctx.fillStyle = 'rgba(120,90,40,0.35)';
    for (let i = 3; i < ch.length - 3; i += 5) {
      ctx.beginPath();
      ctx.arc(ch[i].x, ch[i].y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Tarmac with white edges and a dashed centre line.
  strokePath(ctx, track.samples, ROAD_HALF * 2 + 14, '#f4f6f8');
  strokePath(ctx, track.samples, ROAD_HALF * 2, '#33384a');
  strokePath(ctx, track.samples, 7, 'rgba(255,255,255,0.75)', true, [34, 40]);
  // Red-white kerb ticks on the outside of the start straight.
  // Start/finish checker band across the road at sample 0.
  const s0 = track.samples[0];
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(s0.angle);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 12; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
      ctx.fillRect(-18 + r * 13, -ROAD_HALF + c * (ROAD_HALF * 2 / 12),
        13, ROAD_HALF * 2 / 12);
    }
  }
  ctx.restore();
  if (opts.menuScene && race.tide.open) {
    // Cover legibility: the flooded shortcut glows and is named,
    // so the hook reads at contact-sheet size.
    strokePath(ctx, ch, CHANNEL_HALF * 2 + 18, 'rgba(127,231,247,0.35)', false);
    strokePath(ctx, ch, 10, 'rgba(255,255,255,0.9)', false, [36, 30]);
    const mid = ch[Math.floor(ch.length / 2)];
    const nxt = ch[Math.floor(ch.length / 2) + 2];
    let ang = Math.atan2(nxt.y - mid.y, nxt.x - mid.x);
    if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
    ctx.save();
    ctx.translate(mid.x, mid.y);
    ctx.rotate(ang);
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(4,48,72,0.92)';
    ctx.strokeText('🌊 FLOODED SHORTCUT', 0, -CHANNEL_HALF - 34);
    ctx.fillStyle = '#bffcff';
    ctx.fillText('🌊 FLOODED SHORTCUT', 0, -CHANNEL_HALF - 34);
    ctx.restore();
  }
  // Tide gate posts at the channel mouth, with a banner rope.
  for (const end of [ch[0], ch[ch.length - 1]]) {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(end.x, end.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = race.tide.open ? '#39c2d7' : '#e4572e';
    ctx.beginPath(); ctx.arc(end.x, end.y, 10, 0, Math.PI * 2); ctx.fill();
  }
  // Decor: palms and rocks, kept off the racing surface by the
  // surface test the generator already guarantees visually.
  for (const d of track.decor) {
    if (scale >= 0.9 &&
      (Math.abs(d.x - cam.x) > VIEW.w / 2 + 80 || Math.abs(d.y - cam.y) > VIEW.h / 2 + 80)) continue;
    if (d.kind === 0) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.strokeStyle = '#2e7d4f';
      ctx.lineWidth = 7 * d.size;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * 22 * d.size, Math.sin(a) * 22 * d.size,
          Math.cos(a) * 38 * d.size, Math.sin(a) * 38 * d.size + 9);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath(); ctx.arc(0, 0, 6 * d.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (d.kind === 1) {
      ctx.fillStyle = '#8d99ae';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 20 * d.size, 14 * d.size, d.rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Oil slicks and tide bombs in flight.
  for (const slick of race.slicks) {
    ctx.fillStyle = 'rgba(18,18,38,0.88)';
    ctx.beginPath();
    ctx.ellipse(slick.x, slick.y, 36, 27, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(130,90,220,0.5)';
    ctx.beginPath();
    ctx.ellipse(slick.x - 9, slick.y - 6, 15, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bomb of race.bombs) {
    const lift = Math.sin((0.85 - bomb.t) / 0.85 * Math.PI) * 46;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.arc(bomb.x, bomb.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#118ab2';
    ctx.beginPath(); ctx.arc(bomb.x, bomb.y - lift, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✸', bomb.x, bomb.y - lift + 7);
  }
  // Item boxes: glowing crates with a ? that reads before you hit it.
  for (const box of race.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(t * 3.4 + box.x * 0.05) * 4;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(t * 2 + box.y * 0.04) * 0.16);
    ctx.shadowColor = '#ffd23f';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ff9f1c';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    const s = 21;
    ctx.beginPath();
    ctx.roundRect(-s, -s, s * 2, s * 2, 8);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#5c2e00';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 12);
    ctx.restore();
  }
  // Karts, slowest first so the leader draws on top.
  const sorted = [...race.karts].sort((a, b) => b.place - a.place);
  for (const kart of sorted) drawKart(ctx, kart, t, opts);
  // Particles (spray, sparks, splash).
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawKart(ctx, kart, t, opts = {}) {
  const boost = opts.kartBoost || 1;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.scale(boost, boost);
  ctx.translate(-kart.x, -kart.y);
  ctx.translate(kart.x, kart.y);
  // Wake and spray on the flooded channel.
  if (kart.spray > 0.05) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < (opts.menuScene ? 3 : 7); i++) {
      const back = 26 + i * 13 + Math.sin(t * 22 + i * 2.1) * 6;
      ctx.beginPath();
      ctx.arc(-Math.cos(kart.angle) * back + (Math.random() - 0.5) * 22,
        -Math.sin(kart.angle) * back + (Math.random() - 0.5) * 22,
        6 + i * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.rotate(kart.angle);
  // Shadow, wheels, body, nose, seat, helmet.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(3, 6, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14141f';
  for (const [wx, wy] of [[19, -23], [19, 23], [-19, -24], [-19, 24]]) {
    ctx.beginPath();
    ctx.roundRect(wx - 10, wy - 7, 20, 14, 5);
    ctx.fill();
  }
  if (kart.boostT > 0) {
    const flame = 26 + Math.sin(t * 40) * 10;
    const fg = ctx.createLinearGradient(-30, 0, -30 - flame, 0);
    fg.addColorStop(0, '#fff3b0');
    fg.addColorStop(0.5, '#ff9f1c');
    fg.addColorStop(1, 'rgba(230,57,70,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-28, -11);
    ctx.lineTo(-30 - flame, 0);
    ctx.lineTo(-28, 11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = kart.spec.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-31, -21, 62, 42, 15);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = kart.spec.accent;
  ctx.beginPath();
  ctx.roundRect(12, -15, 20, 30, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,20,31,0.9)';
  ctx.beginPath();
  ctx.roundRect(-16, -14, 24, 28, 8);
  ctx.fill();
  // Driver helmet in kart colour with a white stripe.
  ctx.fillStyle = kart.spec.color;
  ctx.beginPath(); ctx.arc(-4, 0, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-15, 0); ctx.lineTo(7, 0);
  ctx.stroke();
  if (kart.drifting) {
    ctx.fillStyle = kart.driftCharge > 0.5 ? '#39c2d7' : '#ffd23f';
    for (const wy of [-24, 24]) {
      ctx.beginPath();
      ctx.arc(-26 - Math.random() * 12, wy + (Math.random() - 0.5) * 8,
        4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (kart.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(168,218,220,0.95)';
    ctx.fillStyle = 'rgba(168,218,220,0.20)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(kart.x, kart.y, (47 + Math.sin(t * 5) * 3) * boost, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Name tag: YOU in gold, rivals small but named. In the full-island
  // menu scene only YOU is tagged; rival tags would be unreadable dust.
  if (opts.menuScene && !kart.isPlayer) return;
  ctx.save();
  const tag = opts.menuScene ? 44 : (kart.isPlayer ? 21 : 15);
  ctx.font = kart.isPlayer
    ? `900 ${tag}px system-ui, sans-serif`
    : `700 ${tag}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const label = kart.isPlayer ? '▼ YOU' : kart.spec.name;
  ctx.lineWidth = opts.menuScene ? 9 : 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(label, kart.x, kart.y - 42 * boost);
  ctx.fillStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
  ctx.fillText(label, kart.x, kart.y - 42 * boost);
  ctx.restore();
}

function panel(ctx, x, y, w, h, fill = 'rgba(8,32,48,0.82)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawMinimap(ctx, race) {
  const w = 252, h = 186, x = VIEW.w - w - 18, y = 64;
  panel(ctx, x, y, w, h, 'rgba(6,42,64,0.78)');
  const sx = (w - 24) / WORLD.w, sy = (h - 24) / WORLD.h;
  const px = (p) => x + 12 + p.x * sx, py = (p) => y + 12 + p.y * sy;
  ctx.save();
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#e8eef4';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  race.track.samples.forEach((s, i) => {
    if (i % 6) return;
    if (i === 0) ctx.moveTo(px(s), py(s)); else ctx.lineTo(px(s), py(s));
  });
  ctx.closePath();
  ctx.stroke();
  // The channel on the minimap: bright water when open, sand when shut.
  ctx.lineWidth = 8;
  ctx.strokeStyle = race.tide.open ? '#1e90ff' : '#cbb877';
  ctx.beginPath();
  race.track.channel.forEach((s, i) => {
    if (i === 0) ctx.moveTo(px(s), py(s)); else ctx.lineTo(px(s), py(s));
  });
  ctx.stroke();
  for (const kart of race.karts) {
    ctx.fillStyle = kart.spec.color;
    ctx.strokeStyle = kart.isPlayer ? '#fff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(px(kart), py(kart), kart.isPlayer ? 7 : 5.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, race, banner) {
  const me = player(race);
  ctx.save();
  ctx.textAlign = 'left';
  panel(ctx, 18, 16, 300, 92);
  ctx.fillStyle = '#fff';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(me.lap, LAPS)}/${LAPS}`, 36, 64);
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`POS ${me.place}/8`, 36, 100);
  // Tide state, top centre, colour-coded with the channel.
  const label = `${race.tide.name} · GATE ${race.tide.open ? 'OPEN' : 'CLOSED'}`;
  ctx.font = '900 27px system-ui, sans-serif';
  const tw = ctx.measureText(label).width + 44;
  panel(ctx, VIEW.w / 2 - tw / 2, 16, tw, 52,
    race.tide.open ? 'rgba(10,80,140,0.88)' : 'rgba(90,70,20,0.88)');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(label, VIEW.w / 2, 52);
  drawMinimap(ctx, race);
  // Item slot, bottom left: icon, name, key.
  panel(ctx, 18, VIEW.h - 118, 330, 100);
  const item = ITEMS.find((i) => i.id === me.item);
  ctx.textAlign = 'left';
  if (item) {
    ctx.fillStyle = item.color;
    ctx.font = '900 52px system-ui, sans-serif';
    ctx.fillText(item.icon, 38, VIEW.h - 48);
    ctx.fillStyle = '#fff';
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillText(item.name, 104, VIEW.h - 66);
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillStyle = '#bfe3f2';
    ctx.fillText('press E or click to use', 104, VIEW.h - 38);
  } else {
    ctx.fillStyle = '#bfe3f2';
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillText('ITEM: hit a ? box', 38, VIEW.h - 62);
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText('6 items · comebacks included', 38, VIEW.h - 36);
  }
  // Speed, hull and drift charge, bottom right.
  const speed = Math.round(Math.hypot(me.vx, me.vy) * 0.36);
  panel(ctx, VIEW.w - 300, VIEW.h - 118, 282, 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText(`${speed}`, VIEW.w - 108, VIEW.h - 74);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#bfe3f2';
  ctx.fillText('km/h', VIEW.w - 38, VIEW.h - 74);
  ctx.textAlign = 'left';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillStyle = me.hull < 35 ? '#ef476f' : '#06d6a0';
  ctx.fillText(`HULL ${Math.round(me.hull)}`, VIEW.w - 282, VIEW.h - 74);
  // Drift charge bar: fills gold, turns tide-blue when boost-ready.
  ctx.fillStyle = '#fff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('DRIFT', VIEW.w - 282, VIEW.h - 48);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(VIEW.w - 282, VIEW.h - 42, 244, 15);
  ctx.fillStyle = me.driftCharge > 0.5 ? '#39c2d7' : '#ffd23f';
  ctx.fillRect(VIEW.w - 282, VIEW.h - 42,
    244 * Math.min(1, me.driftCharge / 0.9), 15);
  if (banner && banner.t > 0) {
    ctx.globalAlpha = Math.min(1, banner.t);
    ctx.textAlign = 'center';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(4,30,48,0.9)';
    ctx.strokeText(banner.text, VIEW.w / 2, 168);
    ctx.fillStyle = banner.color || '#fff';
    ctx.fillText(banner.text, VIEW.w / 2, 168);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawMenu(ctx, race, menu) {
  // Cover hierarchy (FLOODLOCK lesson): the island is the picture,
  // the pack in the flooded channel is the foreground, and the
  // selector is a strip along the bottom edge — never the focal
  // panel. Title, hook and the 4,608 formula stay readable on top.
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 205);
  grad.addColorStop(0, 'rgba(4,28,44,0.88)');
  grad.addColorStop(1, 'rgba(4,28,44,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, 205);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 82px system-ui, sans-serif';
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(4,30,48,0.95)';
  ctx.strokeText('TIDELOCK GP', VIEW.w / 2, 88);
  ctx.fillText('TIDELOCK GP', VIEW.w / 2, 88);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeText('The sea opens a shortcut every lap — then drowns it behind you.',
    VIEW.w / 2, 130);
  ctx.fillText('The sea opens a shortcut every lap — then drowns it behind you.',
    VIEW.w / 2, 130);
  ctx.fillStyle = '#7fe7f7';
  ctx.font = '900 32px system-ui, sans-serif';
  const formula = `${TOTAL_RACES.toLocaleString('en-US')} RACES = 24 CIRCUITS × 4 TIDE STATES × 8 KARTS × 6 ITEMS`;
  ctx.strokeText(formula, VIEW.w / 2, 172);
  ctx.fillText(formula, VIEW.w / 2, 172);
  // Selector demoted to a bottom strip; START is a small edge button.
  panel(ctx, 56, 636, 1168, 76, 'rgba(6,36,54,0.88)');
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`◀  ${race.track.name}  ▶`, 292, 670);
  ctx.fillStyle = race.tide.color === '#e8d9a0' ? '#e8d9a0' : '#7fe7f7';
  ctx.fillText(`◀  ${race.tide.name}  ▶`, 640, 670);
  ctx.fillStyle = player(race).spec.color;
  ctx.fillText(`◀  KART ${player(race).spec.name}  ▶`, 900, 670);
  ctx.fillStyle = '#bfe3f2';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('A/D circuit · W/S tide · Q/E kart · Arrows/WASD drive · SHIFT drift · E item · 3 laps',
    560, 700);
  ctx.fillStyle = '#06d6a0';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(1046, 650, 162, 48, 13);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#04382a';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('START ▶', 1127, 683);
  ctx.restore();
}

function drawPodium(ctx, race) {
  const rows = podium(race);
  ctx.save();
  ctx.fillStyle = 'rgba(4,28,44,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 360, 70, 720, 520, 'rgba(8,32,48,0.94)');
  ctx.textAlign = 'center';
  const me = player(race);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(me.place === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(me.place)}`,
    VIEW.w / 2, 152);
  ctx.fillStyle = '#7fe7f7';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(`${race.track.name} · LAP ${LAPS}/${LAPS} · ${formatTime(me.finishTime || race.time)}`,
    VIEW.w / 2, 194);
  rows.forEach((kart, i) => {
    const y = 248 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
    ctx.font = kart.isPlayer ? '900 29px system-ui, sans-serif' : '700 26px system-ui, sans-serif';
    ctx.fillText(`${i + 1}.`, VIEW.w / 2 - 300, y);
    ctx.fillStyle = kart.spec.color;
    ctx.beginPath();
    ctx.roundRect(VIEW.w / 2 - 252, y - 24, 44, 28, 8);
    ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
    ctx.fillText(kart.isPlayer ? 'YOU' : kart.spec.driver, VIEW.w / 2 - 192, y);
    ctx.textAlign = 'right';
    ctx.fillText(kart.finished ? formatTime(kart.finishTime) : '—', VIEW.w / 2 + 300, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfe3f2';
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText('ENTER race again · M menu · the tide will not wait', VIEW.w / 2, 566);
  ctx.restore();
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function draw(ctx, view, dt) {
  const { race, screen, banner, t } = view;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94; p.vy *= 0.94;
    if (p.t > p.life) particles.splice(i, 1);
  }
  drawSea(ctx, t, screen === 'menu');
  const me = player(race);
  if (screen === 'menu') {
    // Full-island circuit scene centred between title and the
    // bottom selector strip, karts boosted so the pack racing the
    // flooded shortcut reads in the foreground.
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of race.track.samples) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    const bw = maxX - minX + 210, bh = maxY - minY + 210;
    const scale = Math.min(1230 / bw, 452 / bh);
    drawWorld(ctx, race,
      { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, t,
      { scale, cy: 410, kartBoost: 1.8, menuScene: true });
  } else {
    const cam = view.cam || { x: me.x, y: me.y };
    drawWorld(ctx, race, cam, t);
  }
  if (screen === 'menu') {
    drawMenu(ctx, race, view.menu);
  } else {
    drawHud(ctx, race, banner);
    if (race.phase === 'countdown') {
      ctx.save();
      ctx.textAlign = 'center';
      const n = Math.ceil(race.countdown);
      ctx.font = '900 150px system-ui, sans-serif';
      ctx.lineWidth = 16;
      ctx.strokeStyle = 'rgba(4,30,48,0.9)';
      const text = race.countdown > 0.4 ? String(Math.min(3, n)) : 'GO!';
      ctx.strokeText(text, VIEW.w / 2, VIEW.h / 2 + 40);
      ctx.fillStyle = text === 'GO!' ? '#06d6a0' : '#ffd23f';
      ctx.fillText(text, VIEW.w / 2, VIEW.h / 2 + 40);
      ctx.restore();
    }
    if (screen === 'podium') drawPodium(ctx, race);
  }
}
