// Race simulation, pure and headless: 8 karts, drift-charge boost,
// item boxes, oil, magnet tow, tide bombs, hull damage and repair,
// lap counting off spline progress, and the tide gate advancing one
// state every lap. The renderer only reads this; tests drive it
// directly with scripted inputs.

import { KARTS, ITEMS, LAPS, tideForLap, itemWeights } from './config.js';
import { buildCircuit, surfaceAt, progressOf, gridSlot, angleDiff } from './track.js';
import { rng, pickWeighted } from './random.js';

const BASE_TOP = 430;      // px/s at stat 1.0 on dry tarmac
const BASE_ACCEL = 330;

export function newRace({ circuit = 0, startTide = 0, playerKart = 0, seed = 7 } = {}) {
  const track = buildCircuit(circuit);
  const rand = rng(track.seed * 31 + startTide * 101 + seed);
  const aiSpecs = KARTS.map((_, i) => i).filter((i) => i !== playerKart);
  const order = [...aiSpecs.slice(0, 5), playerKart, ...aiSpecs.slice(5)];
  const karts = order.map((specIdx, slot) => {
    const g = gridSlot(track, slot);
    return {
      spec: KARTS[specIdx], specIdx, slot,
      isPlayer: specIdx === playerKart,
      x: g.x, y: g.y, vx: 0, vy: 0, angle: g.angle,
      hint: g.index, lapProgRaw: g.index,
      totalProg: -((track.count - g.index) % track.count),
      lap: 1, place: slot + 1,
      item: null, shield: false, spinT: 0, boostT: 0, towT: 0,
      hull: KARTS[specIdx].hull, drifting: false, driftCharge: 0,
      surface: 'road', finished: false, finishTime: 0,
      aiLine: (rand() - 0.5) * 70, aiSkill: 0.93 + rand() * 0.10,
      aiShortcut: rand() < 0.65, aiItemT: 2 + rand() * 5,
      spray: 0,
    };
  });
  const boxes = [];
  for (const row of track.itemRows) {
    for (const side of [-48, -16, 16, 48]) {
      const s = track.samples[row];
      boxes.push({
        x: s.x + Math.cos(s.angle + Math.PI / 2) * side,
        y: s.y + Math.sin(s.angle + Math.PI / 2) * side,
        active: true, respawnT: 0, row,
      });
    }
  }
  return {
    track, karts, boxes, slicks: [], bombs: [], events: [],
    startTide, tide: tideForLap(startTide, 1), leaderLap: 1,
    time: 0, countdown: 3.2, phase: 'countdown',
    rand, finishOrder: [], playerPlace: 8,
  };
}

export function player(race) {
  return race.karts.find((k) => k.isPlayer);
}

function surfaceGrip(race, kart) {
  if (kart.surface === 'channel') {
    return race.tide.open ? race.tide.grip : 0.55;
  }
  if (kart.surface === 'off') return 0.45;
  return 1;
}

function surfaceTop(race, kart) {
  let top = BASE_TOP * kart.spec.top;
  if (kart.surface === 'channel') top *= race.tide.speed;
  else if (kart.surface === 'off') top *= 0.42;
  if (kart.hull < 35) top *= 0.82;               // limping home
  if (kart.boostT > 0) top *= 1.45;
  if (kart.towT > 0) top *= 1.30;
  return top;
}

export function giveItem(race, kart) {
  const idx = pickWeighted(race.rand, itemWeights(kart.place));
  kart.item = ITEMS[idx].id;
  race.events.push({ type: 'pickup', kart, item: ITEMS[idx] });
  return kart.item;
}

export function spinKart(race, kart, cause) {
  if (kart.shield) {
    kart.shield = false;
    race.events.push({ type: 'shieldBlock', kart, cause });
    return false;
  }
  if (kart.spinT > 0) return false;
  kart.spinT = 1.15;
  kart.hull = Math.max(5, kart.hull - 22);
  kart.drifting = false;
  kart.driftCharge = 0;
  race.events.push({ type: 'spin', kart, cause });
  return true;
}

export function useItem(race, kart) {
  if (!kart.item || kart.spinT > 0 || kart.finished) return null;
  const item = kart.item;
  kart.item = null;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  if (item === 'boost') kart.boostT = Math.max(kart.boostT, 1.6);
  if (item === 'shield') kart.shield = true;
  if (item === 'oil') {
    race.slicks.push({ x: kart.x - fx * 46, y: kart.y - fy * 46, owner: kart, t: 14 });
  }
  if (item === 'magnet') kart.towT = 2.4;
  if (item === 'bomb') {
    race.bombs.push({
      x: kart.x + fx * 30, y: kart.y + fy * 30,
      vx: kart.vx + fx * 380, vy: kart.vy + fy * 380,
      owner: kart, t: 0.85,
    });
  }
  if (item === 'repair') {
    kart.hull = kart.spec.hull;
    kart.boostT = Math.max(kart.boostT, 0.7);
  }
  race.events.push({ type: 'use', kart, item });
  return item;
}

// AI steering: aim at a point up the racing line (or up the flooded
// channel when the gate is open and this driver fancies it), brake
// for curvature, drift the fast bends, spend items on a timer.
function aiControl(race, kart, dt) {
  const track = race.track;
  const speed = Math.hypot(kart.vx, kart.vy);
  const ahead = 26 + Math.floor(speed / 9);
  let tx, ty;
  const toEntry = ((track.entry - kart.hint) % track.count + track.count) % track.count;
  const wantChannel = race.tide.open && kart.aiShortcut &&
    (kart.surface === 'channel' || toEntry < 55);
  if (kart.surface === 'channel') {
    const surf = surfaceAt(track, kart.x, kart.y, kart.hint);
    const t = Math.max(0, Math.min(1, Math.max(0, surf.chanT) + 0.16));
    const p = track.channel[Math.min(track.channel.length - 1,
      Math.floor(t * (track.channel.length - 1)))];
    tx = p.x; ty = p.y;
  } else if (wantChannel) {
    const p = track.channel[4];
    tx = p.x; ty = p.y;
  } else {
    const s = track.samples[(kart.hint + ahead) % track.count];
    tx = s.x + Math.cos(s.angle + Math.PI / 2) * kart.aiLine;
    ty = s.y + Math.sin(s.angle + Math.PI / 2) * kart.aiLine;
  }
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleDiff(want, kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const curve = track.samples[(kart.hint + 40) % track.count].curve;
  // Mild rubber-banding: the pack stays a pack, the leader stays honest.
  const band = 1 + Math.max(-0.03, Math.min(0.05, (kart.place - 4) * 0.008));
  const targetTop = BASE_TOP * kart.spec.top * kart.aiSkill * band *
    (curve > 0.85 ? 0.62 : curve > 0.5 ? 0.80 : 1);
  kart.aiItemT -= dt;
  if (kart.item && kart.aiItemT <= 0) {
    useItem(race, kart);
    kart.aiItemT = 3 + race.rand() * 6;
  }
  return {
    steer,
    throttle: speed < targetTop || kart.surface === 'channel',
    brake: speed > targetTop * 1.18 && Math.abs(diff) > 0.5,
    drift: Math.abs(diff) > 0.55 && speed > 260 && kart.surface === 'road',
    useItem: false,
  };
}

// The same steering the AI uses, exposed so screenshot staging and
// the finish-line cruise can drive the player's kart hands-free.
export function autopilot(race, kart, dt) {
  return aiControl(race, kart, dt);
}

function driveKart(race, kart, input, dt) {
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let fwd = kart.vx * fx + kart.vy * fy;
  let lat = -kart.vx * fy + kart.vy * fx;
  const speed = Math.hypot(kart.vx, kart.vy);
  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.angle += dt * 9;
    fwd *= Math.max(0, 1 - dt * 2.6);
    lat *= Math.max(0, 1 - dt * 2.6);
  } else {
    const grip = surfaceGrip(race, kart) * kart.spec.grip;
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && fwd > 190;
    if (wantDrift) {
      if (!kart.drifting) { kart.drifting = true; kart.driftCharge = 0; }
      kart.driftCharge = Math.min(1.6, kart.driftCharge + dt * kart.spec.drift);
    } else if (kart.drifting) {
      kart.drifting = false;
      if (kart.driftCharge > 0.5) {
        kart.boostT = Math.max(kart.boostT, 0.55 + kart.driftCharge * 0.55);
        race.events.push({ type: 'driftBoost', kart, charge: kart.driftCharge });
      }
      kart.driftCharge = 0;
    }
    const steerRate = (kart.drifting ? 2.9 : 2.15) *
      Math.min(1, Math.abs(fwd) / 150) * (fwd < 0 ? -1 : 1);
    kart.angle += input.steer * steerRate * dt * (0.55 + 0.45 * grip);
    const top = surfaceTop(race, kart);
    if (input.throttle) {
      fwd += BASE_ACCEL * kart.spec.accel * dt * (kart.boostT > 0 ? 1.7 : 1);
    }
    if (input.brake) fwd -= (fwd > 30 ? 520 : 190) * dt; // brake, then reverse
    if (kart.towT > 0) {
      const aheadKart = race.karts
        .filter((k) => k !== kart && k.totalProg > kart.totalProg)
        .sort((a, b) => a.totalProg - b.totalProg)[0];
      if (aheadKart) {
        const d = Math.hypot(aheadKart.x - kart.x, aheadKart.y - kart.y);
        if (d > 60) fwd += 420 * dt;
      }
    }
    // Drag toward the surface top speed; boost punches through it.
    const drag = kart.surface === 'off' ? 1.5 : 0.55;
    if (fwd > top) fwd -= (fwd - top) * Math.min(1, dt * (kart.boostT > 0 ? 0.7 : drag * 2.2));
    if (!input.throttle && !input.brake) fwd *= Math.max(0, 1 - dt * 0.35);
    fwd = Math.max(-130, fwd);
    const latKill = kart.drifting ? 1.6 : 7.5 * grip;
    lat *= Math.max(0, 1 - dt * latKill);
    if (kart.boostT > 0) kart.boostT -= dt;
    if (kart.towT > 0) kart.towT -= dt;
  }
  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * fwd - nfy * lat;
  kart.vy = nfy * fwd + nfx * lat;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.spray = kart.surface === 'channel' && race.tide.open
    ? Math.min(1, speed / 420) : Math.max(0, kart.spray - dt * 2);
}

function updateProgress(race, kart) {
  const track = race.track;
  const surf = surfaceAt(track, kart.x, kart.y, kart.hint);
  kart.surface = surf.kind;
  kart.hint = surf.index;
  const prog = progressOf(track, surf);
  let delta = prog - kart.lapProgRaw;
  if (kart.lapProgRaw === undefined) delta = 0;
  if (delta > track.count / 2) delta -= track.count;
  if (delta < -track.count / 2) delta += track.count;
  // Grid slots sit behind the line: lapProg starts negative there.
  kart.totalProg += delta;
  kart.lapProgRaw = prog;
  const newLap = Math.max(1, Math.floor(kart.totalProg / track.count) + 1);
  if (newLap > kart.lap && !kart.finished) {
    kart.lap = newLap;
    race.events.push({ type: 'lap', kart, lap: newLap });
  }
  if (!kart.finished && kart.totalProg >= LAPS * track.count) {
    kart.finished = true;
    kart.finishTime = race.time;
    race.finishOrder.push(kart);
    race.events.push({ type: 'finish', kart, place: race.finishOrder.length });
  }
}

export function step(race, input, dt) {
  race.events.length = 0;
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.events.push({ type: 'go' });
    }
    return race;
  }
  // After the player finishes the field keeps racing so the podium
  // shows real times for all eight karts.
  race.time += dt;
  for (const kart of race.karts) {
    const control = kart.isPlayer
      ? input
      : (kart.finished ? { steer: 0, throttle: true, brake: false, drift: false } : aiControl(race, kart, dt));
    if (kart.isPlayer && input.useItem) useItem(race, kart);
    driveKart(race, kart, control, dt);
    updateProgress(race, kart);
  }
  // Kart-on-kart: soft circles, a shove and a scrape of hull.
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i], b = race.karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 44) {
        const push = (44 - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = Math.abs((b.vx - a.vx) * ux + (b.vy - a.vy) * uy);
        if (rel > 190) {
          a.hull = Math.max(5, a.hull - 6);
          b.hull = Math.max(5, b.hull - 6);
        }
      }
    }
  }
  // Item boxes.
  for (const box of race.boxes) {
    if (!box.active) {
      box.respawnT -= dt;
      if (box.respawnT <= 0) box.active = true;
      continue;
    }
    for (const kart of race.karts) {
      if (!kart.item && Math.hypot(kart.x - box.x, kart.y - box.y) < 38) {
        box.active = false;
        box.respawnT = 6;
        giveItem(race, kart);
        break;
      }
    }
  }
  // Oil slicks.
  for (const slick of race.slicks) {
    slick.t -= dt;
    for (const kart of race.karts) {
      if (kart !== slick.owner && kart.spinT <= 0 &&
          Math.hypot(kart.x - slick.x, kart.y - slick.y) < 34) {
        if (spinKart(race, kart, 'oil')) slick.t = 0;
      }
    }
  }
  race.slicks = race.slicks.filter((s) => s.t > 0);
  // Tide bombs.
  for (const bomb of race.bombs) {
    bomb.t -= dt;
    bomb.x += bomb.vx * dt;
    bomb.y += bomb.vy * dt;
    if (bomb.t <= 0) {
      race.events.push({ type: 'bombBlast', x: bomb.x, y: bomb.y });
      for (const kart of race.karts) {
        if (kart !== bomb.owner &&
            Math.hypot(kart.x - bomb.x, kart.y - bomb.y) < 125) {
          spinKart(race, kart, 'bomb');
        }
      }
    }
  }
  race.bombs = race.bombs.filter((b) => b.t > 0);
  // Places and the tide gate: when the leader starts a new lap the
  // sea moves, for everyone, mid-race.
  const ranked = [...race.karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished && b.finished ? a.finishTime - b.finishTime : b.totalProg - a.totalProg));
  ranked.forEach((kart, i) => { kart.place = i + 1; });
  race.playerPlace = player(race).place;
  const leaderLap = Math.min(LAPS, Math.max(...race.karts.map((k) => k.lap)));
  if (leaderLap > race.leaderLap) {
    race.leaderLap = leaderLap;
    race.tide = tideForLap(race.startTide, leaderLap);
    race.events.push({ type: 'tide', tide: race.tide, lap: leaderLap });
  }
  if (race.phase !== 'done' &&
      (player(race).finished || race.finishOrder.length === race.karts.length)) {
    race.phase = 'done';
    race.events.push({ type: 'raceDone' });
  }
  return race;
}

export function podium(race) {
  return [...race.karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished && b.finished ? a.finishTime - b.finishTime : b.totalProg - a.totalProg));
}
