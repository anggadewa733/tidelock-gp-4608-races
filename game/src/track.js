// Procedural circuits: a seeded ring of control points around a
// lagoon, smoothed into a closed Catmull-Rom spline. One loop of
// every circuit is cut by the tide channel — a chord the sea floods
// or drains each lap. Surface queries answer road / channel / sand /
// offroad, and progress is measured in spline samples so laps,
// positions and the finish line all agree.

import { CIRCUITS } from './config.js';
import { rng } from './random.js';

export const WORLD = { w: 2600, h: 1900 };
export const ROAD_HALF = 92;      // half-width of the tarmac
export const CHANNEL_HALF = 74;   // half-width of the tide channel
const SAMPLES = 720;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildCircuit(index) {
  const spec = CIRCUITS[index % CIRCUITS.length];
  const rand = rng(spec.seed);
  const cx = WORLD.w / 2, cy = WORLD.h / 2;
  const points = 13 + Math.floor(rand() * 4); // 13-16 control points
  const squash = 0.66 + rand() * 0.12;
  const ctrl = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = 760 + (rand() - 0.5) * 430 + Math.sin(a * 3 + spec.seed) * 90;
    ctrl.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * squash,
    });
  }
  // Smooth the ring once so no control point makes a kink the AI
  // cannot hold; the seed still decides the shape.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < points; i++) {
      const p = ctrl[i], q = ctrl[(i + 1) % points], o = ctrl[(i + points - 1) % points];
      p.x = p.x * 0.5 + (q.x + o.x) * 0.25;
      p.y = p.y * 0.5 + (q.y + o.y) * 0.25;
    }
  }
  const samples = [];
  for (let i = 0; i < SAMPLES; i++) {
    const f = (i / SAMPLES) * points;
    const seg = Math.floor(f) % points;
    const t = f - Math.floor(f);
    const p = catmull(
      ctrl[(seg + points - 1) % points], ctrl[seg],
      ctrl[(seg + 1) % points], ctrl[(seg + 2) % points], t);
    samples.push(p);
  }
  for (let i = 0; i < SAMPLES; i++) {
    const a = samples[i], b = samples[(i + 1) % SAMPLES];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    a.curve = Math.abs(angleDiff(samples[(i + 14) % SAMPLES].angle, a.angle));
  }
  // The tide channel: a chord cutting roughly a fifth of the lap.
  // Entry sits just past a quarter lap so the grid never starts in it.
  const entry = Math.floor(SAMPLES * (0.30 + rand() * 0.12));
  const span = Math.floor(SAMPLES * (0.17 + rand() * 0.05));
  const exit = (entry + span) % SAMPLES;
  const a = samples[entry], b = samples[exit];
  const bend = (rand() - 0.5) * 260;
  const mx = (a.x + b.x) / 2 + Math.cos(a.angle + Math.PI / 2) * bend;
  const my = (a.y + b.y) / 2 + Math.sin(a.angle + Math.PI / 2) * bend;
  const channel = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, u = 1 - t;
    channel.push({
      x: u * u * a.x + 2 * u * t * mx + t * t * b.x,
      y: u * u * a.y + 2 * u * t * my + t * t * b.y,
      t,
    });
  }
  // Item rows: five rows of four boxes across the road.
  const itemRows = [0.10, 0.26, 0.52, 0.66, 0.78].map((f) =>
    Math.floor(f * SAMPLES));
  // Decor: seeded palms and rocks, kept clear of tarmac and channel
  // so nothing ever grows through the racing surface.
  const decor = [];
  for (let i = 0; i < 400 && decor.length < 130; i++) {
    const x = 60 + rand() * (WORLD.w - 120);
    const y = 60 + rand() * (WORLD.h - 120);
    let clear = true;
    for (let s = 0; s < SAMPLES; s += 6) {
      const p = samples[s];
      if ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) <
          (ROAD_HALF + 52) * (ROAD_HALF + 52)) { clear = false; break; }
    }
    if (clear) {
      for (const p of channel) {
        if ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) <
            (CHANNEL_HALF + 46) * (CHANNEL_HALF + 46)) { clear = false; break; }
      }
    }
    if (!clear) continue;
    decor.push({
      x, y,
      kind: Math.floor(rand() * 3),
      size: 0.7 + rand() * 0.9,
      rot: rand() * Math.PI * 2,
    });
  }
  return {
    index, name: spec.name, seed: spec.seed, samples, channel,
    entry, exit, span, itemRows, decor, count: SAMPLES,
  };
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function distToSegment(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - a.x) * dx + (py - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const qx = a.x + dx * t, qy = a.y + dy * t;
  return { d: Math.hypot(px - qx, py - qy), t };
}

// Nearest spline sample near a hint index (karts move a few samples
// per tick, so a window search is exact and cheap).
export function nearestSample(track, x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 90; k++) {
    const i = ((hint + k) % track.count + track.count) % track.count;
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function channelDistance(track, x, y) {
  let best = Infinity, bestT = 0;
  const ch = track.channel;
  for (let i = 0; i < ch.length - 1; i++) {
    const { d, t } = distToSegment(x, y, ch[i], ch[i + 1]);
    if (d < best) { best = d; bestT = (i + t) / (ch.length - 1); }
  }
  return { dist: best, t: bestT };
}

// What is under a kart: 'road', 'channel' (the tide cut), or 'off'
// (sand and grass — slow). Channel wins ties so the shortcut reads.
export function surfaceAt(track, x, y, hint) {
  const near = nearestSample(track, x, y, hint);
  const chan = channelDistance(track, x, y);
  if (chan.dist < CHANNEL_HALF && chan.dist < near.dist + 30) {
    return { kind: 'channel', index: near.index, chanT: chan.t, dist: chan.dist };
  }
  if (near.dist < ROAD_HALF) {
    return { kind: 'road', index: near.index, chanT: -1, dist: near.dist };
  }
  return { kind: 'off', index: near.index, chanT: -1, dist: near.dist };
}

// Progress in samples along the lap. On the channel, progress is
// interpolated between entry and exit, so cutting the loop counts
// exactly the samples you skipped — no more, no less.
export function progressOf(track, surf) {
  if (surf.kind === 'channel' && surf.chanT >= 0) {
    return (track.entry + surf.chanT * track.span) % track.count;
  }
  return surf.index;
}

// Grid slot i: two columns behind the start line, player last row
// centre so the whole field is in frame at the lights.
export function gridSlot(track, i) {
  const back = 26 + Math.floor(i / 2) * 34;
  const idx = ((track.count - back) % track.count + track.count) % track.count;
  const s = track.samples[idx];
  const side = i % 2 === 0 ? -42 : 42;
  return {
    x: s.x + Math.cos(s.angle + Math.PI / 2) * side,
    y: s.y + Math.sin(s.angle + Math.PI / 2) * side,
    angle: s.angle, index: idx,
  };
}
