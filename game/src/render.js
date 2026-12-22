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

function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0b5e7a');
  g.addColorStop(1, '#083f5c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawWorld(ctx, race, cam, t) {
  const track = race.track;
  ctx.save();
  ctx.translate(VIEW.w / 2 - cam.x, VIEW.h / 2 - cam.y);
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
    if (Math.abs(d.x - cam.x) > VIEW.w / 2 + 80 || Math.abs(d.y - cam.y) > VIEW.h / 2 + 80) continue;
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
  for (const kart of sorted) drawKart(ctx, kart, t);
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

function drawKart(ctx, kart, t) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Wake and spray on the flooded channel.
  if (kart.spray > 0.05) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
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
    ctx.arc(kart.x, kart.y, 47 + Math.sin(t * 5) * 3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Name tag: YOU in gold, rivals small but named.
  ctx.save();
  ctx.font = kart.isPlayer ? '900 21px system-ui, sans-serif' : '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = kart.isPlayer ? '▼ YOU' : kart.spec.name;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(label, kart.x, kart.y - 42);
  ctx.fillStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
  ctx.fillText(label, kart.x, kart.y - 42);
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
  // The grid is live behind the title: karts on the line, the lagoon,
  // and the channel in whatever state lap 1 starts with.
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 430);
  grad.addColorStop(0, 'rgba(4,28,44,0.92)');
  grad.addColorStop(1, 'rgba(4,28,44,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 104px system-ui, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(4,30,48,0.95)';
  ctx.strokeText('TIDELOCK GP', VIEW.w / 2, 122);
  ctx.fillText('TIDELOCK GP', VIEW.w / 2, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeText('The sea opens a shortcut every lap — then drowns it behind you.',
    VIEW.w / 2, 176);
  ctx.fillText('The sea opens a shortcut every lap — then drowns it behind you.',
    VIEW.w / 2, 176);
  ctx.fillStyle = '#7fe7f7';
  ctx.font = '900 35px system-ui, sans-serif';
  const formula = `${TOTAL_RACES.toLocaleString('en-US')} RACES = 24 CIRCUITS × 4 TIDE STATES × 8 KARTS × 6 ITEMS`;
  ctx.strokeText(formula, VIEW.w / 2, 236);
  ctx.fillText(formula, VIEW.w / 2, 236);
  // Selection strip: circuit, starting tide, your kart.
  panel(ctx, VIEW.w / 2 - 470, 256, 940, 104);
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`◀  ${race.track.name}  ▶`, VIEW.w / 2 - 300, 302);
  ctx.fillStyle = race.tide.color === '#e8d9a0' ? '#e8d9a0' : '#7fe7f7';
  ctx.fillText(`◀  ${race.tide.name}  ▶`, VIEW.w / 2 + 40, 302);
  ctx.fillStyle = player(race).spec.color;
  ctx.fillText(`◀  KART ${player(race).spec.name}  ▶`, VIEW.w / 2 + 330, 302);
  ctx.fillStyle = '#bfe3f2';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('A/D circuit · W/S tide · Q/E kart · ENTER or click START', VIEW.w / 2, 340);
  // Start button.
  ctx.fillStyle = '#06d6a0';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(VIEW.w / 2 - 170, 374, 340, 70, 18);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#04382a';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('START RACE', VIEW.w / 2, 421);
  ctx.fillStyle = 'rgba(4,28,44,0.72)';
  ctx.fillRect(0, VIEW.h - 48, VIEW.w, 48);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.lineWidth = 3;
  ctx.fillText('Arrows/WASD drive · SHIFT drift for boost · E use item · 3 laps · cross the finish first',
    VIEW.w / 2, VIEW.h - 17);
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
  drawSea(ctx, t);
  const me = player(race);
  const cam = view.cam || { x: me.x, y: me.y };
  drawWorld(ctx, race, cam, t);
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
