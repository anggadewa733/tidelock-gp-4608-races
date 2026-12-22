// TIDELOCK GP — the sea opens a shortcut every lap, then drowns it
// behind you: 4,608 races (24 circuits x 4 tide states x 8 karts
// x 6 items). Menu, countdown, three laps against seven rivals,
// the tide gate moving under you, and a podium. Screenshot staging
// (?shot=cover|gate|drift|podium) drives the real simulation with
// the autopilot to the moment each frame needs.

import { CIRCUITS, TIDES, KARTS } from './config.js';
import { newRace, step, player, autopilot } from './state.js';
import { surfaceAt } from './track.js';
import { draw, burst, VIEW } from './render.js';
import { makeInput } from './input.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = makeInput(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const menu = { circuit: 0, tide: 1, kart: 0 };
let screen = 'menu';
let race = newRace({ circuit: menu.circuit, startTide: menu.tide, playerKart: menu.kart });
let banner = { text: '', t: 0, color: '#fff' };
let podiumAt = 0;
let lastCount = 4;

function rebuildPreview() {
  race = newRace({ circuit: menu.circuit, startTide: menu.tide, playerKart: menu.kart });
}

function startRace() {
  unlockAudio();
  rebuildPreview();
  screen = 'race';
  podiumAt = 0;
  lastCount = 4;
  banner = { text: `${race.track.name.toUpperCase()} — ${race.tide.banner}`, t: 2.6, color: '#7fe7f7' };
  status.textContent = `Race started on ${race.track.name}. ${race.tide.banner}.`;
}

function handleEvents() {
  for (const ev of race.events) {
    if (ev.type === 'go') { sfx.go(); banner = { text: 'GO!', t: 1.1, color: '#06d6a0' }; }
    if (ev.type === 'tide') {
      sfx.tideBell();
      banner = {
        text: `${ev.tide.banner} — LAP ${ev.lap}`,
        t: 3.2, color: ev.tide.open ? '#7fe7f7' : '#e8d9a0',
      };
      status.textContent = banner.text;
    }
    if (ev.type === 'lap' && ev.kart.isPlayer) {
      banner = { text: ev.lap >= 3 ? 'FINAL LAP!' : `LAP ${ev.lap}`, t: 2.0, color: '#ffd23f' };
    }
    if (ev.type === 'pickup' && ev.kart.isPlayer) {
      sfx.pickup();
      burst(ev.kart.x, ev.kart.y, '#ffd23f', 16, 180);
      status.textContent = `Picked up ${ev.item.name}: ${ev.item.blurb}.`;
    }
    if (ev.type === 'use' && ev.kart.isPlayer) {
      if (ev.item === 'boost' || ev.item === 'magnet') sfx.boost();
      if (ev.item === 'shield') sfx.shield();
      if (ev.item === 'bomb') sfx.splash();
    }
    if (ev.type === 'driftBoost' && ev.kart.isPlayer) sfx.boost();
    if (ev.type === 'spin') {
      burst(ev.kart.x, ev.kart.y, '#a8dadc', 22, 240);
      if (ev.kart.isPlayer) { sfx.spin(); banner = { text: 'SPUN OUT!', t: 1.4, color: '#ef476f' }; }
    }
    if (ev.type === 'shieldBlock' && ev.kart.isPlayer) {
      sfx.shield();
      banner = { text: 'SHIELD BLOCKED IT!', t: 1.6, color: '#a8dadc' };
    }
    if (ev.type === 'bombBlast') {
      sfx.splash();
      burst(ev.x, ev.y, '#39c2d7', 42, 340);
      burst(ev.x, ev.y, '#ffffff', 24, 220);
    }
    if (ev.type === 'finish' && ev.kart.isPlayer) {
      sfx.finish();
      podiumAt = performance.now() + 1600;
    }
  }
}

function menuKeys(pressed, click) {
  let changed = false;
  if (pressed.has('a')) { menu.circuit = (menu.circuit + CIRCUITS.length - 1) % CIRCUITS.length; changed = true; }
  if (pressed.has('d')) { menu.circuit = (menu.circuit + 1) % CIRCUITS.length; changed = true; }
  if (pressed.has('w')) { menu.tide = (menu.tide + 1) % TIDES.length; changed = true; }
  if (pressed.has('s')) { menu.tide = (menu.tide + TIDES.length - 1) % TIDES.length; changed = true; }
  if (pressed.has('q')) { menu.kart = (menu.kart + KARTS.length - 1) % KARTS.length; changed = true; }
  if (pressed.has('e')) { menu.kart = (menu.kart + 1) % KARTS.length; changed = true; }
  if (changed) rebuildPreview();
  const startClicked = click && click.x > 1046 && click.x < 1208 &&
    click.y > 650 && click.y < 698;
  if (pressed.has('enter') || startClicked) startRace();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const pressed = input.takePressed();
  const click = input.takeClick();
  if (click) unlockAudio();
  if (screen === 'menu') {
    menuKeys(pressed, click);
  } else if (screen === 'race') {
    if (pressed.has('m')) { screen = 'menu'; rebuildPreview(); }
    const me = player(race);
    const drive = me.finished ? autopilot(race, me, dt) : input.drive();
    if (click && !me.finished) drive.useItem = true;
    if (pressed.has('e')) drive.useItem = true;
    // Fixed-step the sim so physics is frame-rate independent.
    let remaining = dt;
    while (remaining > 0) {
      const h = Math.min(remaining, 1 / 60);
      step(race, drive, h);
      handleEvents();
      drive.useItem = false;
      remaining -= h;
    }
    if (race.phase === 'countdown') {
      const n = Math.ceil(race.countdown);
      if (n < lastCount && n >= 1) { sfx.count(); lastCount = n; }
    }
    if (podiumAt && now > podiumAt) screen = 'podium';
  } else if (screen === 'podium') {
    // Field keeps finishing behind the podium panel.
    step(race, autopilot(race, player(race), dt), dt);
    if (pressed.has('enter')) startRace();
    if (pressed.has('m')) { screen = 'menu'; rebuildPreview(); }
  }
  if (banner.t > 0) banner.t -= dt;
  const me = player(race);
  const cam = screen === 'menu'
    ? { x: me.x + 300, y: me.y - 30 }
    : { x: me.x + me.vx * 0.22, y: me.y + me.vy * 0.22 };
  draw(ctx, { race, screen, banner, menu, cam, t: now / 1000 }, dt);
  requestAnimationFrame(frame);
}

// --- Screenshot staging: real simulation, autopilot at the wheel ---
function simulateUntil(raceSim, condition, maxSteps = 30000) {
  const dt = 1 / 30;
  for (let i = 0; i < maxSteps; i++) {
    const me = player(raceSim);
    step(raceSim, autopilot(raceSim, me, dt), dt);
    if (condition(raceSim, me, i)) return true;
  }
  return false;
}

function stageShot(name) {
  if (name === 'cover') {
    // Cover = the island with the pack already racing the flooded
    // shortcut, not karts parked on a grid behind a menu panel.
    // Real simulation, autopilot at the wheel, first seed where the
    // player is mid-channel with rivals around.
    menu.circuit = 15; menu.tide = 1; menu.kart = 0;
    for (let seed = 3; seed < 40; seed++) {
      race = newRace({ circuit: 15, startTide: 1, playerKart: 0, seed });
      const ok = simulateUntil(race, (r, me) => {
        const s = surfaceAt(r.track, me.x, me.y, me.hint);
        if (!(s.kind === 'channel' && s.chanT > 0.3 && s.chanT < 0.7 && r.tide.open)) {
          return false;
        }
        const near = r.karts.filter((k) => k !== me &&
          Math.hypot(k.x - me.x, k.y - me.y) < 620).length;
        return near >= 3;
      });
      if (ok) break;
    }
    const me = player(race);
    me.spray = 1;
    if (!me.item) me.item = 'boost';
    screen = 'menu';
    return;
  }
  if (name === 'gate') {
    // Lap 2, gate just opened, player mid-channel with the pack
    // around and an item in hand.
    race = newRace({ circuit: 2, startTide: 0, playerKart: 0, seed: 3 });
    simulateUntil(race, (r, me) => {
      const s = surfaceAt(r.track, me.x, me.y, me.hint);
      return me.lap >= 2 && s.kind === 'channel' && s.chanT > 0.3 && s.chanT < 0.7;
    });
    const me = player(race);
    if (!me.item) me.item = 'bomb';
    banner = { text: 'TIDE GATE OPEN — LAP 2', t: 3, color: '#7fe7f7' };
    screen = 'race';
    return;
  }
  if (name === 'drift') {
    // Mid-channel on a flooded lap, drifting through the water.
    race = newRace({ circuit: 2, startTide: 1, playerKart: 0, seed: 5 });
    const ok = simulateUntil(race, (r, me) => {
      const s = surfaceAt(r.track, me.x, me.y, me.hint);
      return s.kind === 'channel' && s.chanT > 0.35 && s.chanT < 0.65 &&
        r.tide.open && Math.hypot(me.vx, me.vy) > 320;
    });
    const me = player(race);
    me.drifting = true;
    me.driftCharge = 0.95;
    me.spray = 1;
    if (!me.item) me.item = 'boost';
    banner = { text: ok ? 'FLOODED SHORTCUT — NO GRIP!' : 'TIDE GATE OPEN', t: 3, color: '#7fe7f7' };
    screen = 'race';
    return;
  }
  if (name === 'podium') {
    // Full honest race on autopilot; pick the first seed where the
    // player podiums so the frame shows a finish worth crossing.
    for (let seed = 3; seed < 40; seed++) {
      race = newRace({ circuit: 2, startTide: 0, playerKart: 0, seed });
      simulateUntil(race, (r) => r.finishOrder.length === 8, 40000);
      if (player(race).place <= 3) break;
    }
    screen = 'podium';
  }
}

// Read-only probe for headless verification: screen, phase, lap,
// place and speed, so a test can drive with real keys and check.
window.__tidelock = () => {
  const me = player(race);
  return {
    screen, phase: race.phase, lap: me.lap, place: me.place,
    speed: Math.round(Math.hypot(me.vx, me.vy)), item: me.item,
    tide: race.tide.id, finished: me.finished,
  };
};

if (shot) {
  stageShot(shot);
  const me = player(race);
  draw(ctx, {
    race, screen, banner, menu,
    cam: screen === 'menu' ? { x: me.x + 300, y: me.y - 30 }
      : { x: me.x + me.vx * 0.22, y: me.y + me.vy * 0.22 },
    t: 12.5,
  }, 0.016);
  document.title = `shot-ready-${shot}`;
} else {
  requestAnimationFrame(frame);
}
