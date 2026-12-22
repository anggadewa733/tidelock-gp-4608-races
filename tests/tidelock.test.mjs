// Headless checks of the hook: 4,608 races decode uniquely, all 24
// circuits generate deterministically with a real tide channel, the
// gate advances one tide state per lap, items do what their names
// say, and a full autopilot race finishes with a podium.
// Run: node tests/tidelock.test.mjs

import assert from 'node:assert';
import {
  CIRCUITS, TIDES, KARTS, ITEMS, TOTAL_RACES, LAPS,
  raceSpec, raceNumber, tideForLap, itemWeights,
} from '../game/src/config.js';
import { buildCircuit, surfaceAt, channelDistance } from '../game/src/track.js';
import {
  newRace, step, player, autopilot, useItem, spinKart, podium,
} from '../game/src/state.js';

// Quantity math: 24 x 4 x 8 x 6 = 4,608, each decoding uniquely.
assert.equal(24 * 4 * 8 * 6, TOTAL_RACES);
assert.equal(CIRCUITS.length, 24);
assert.equal(TIDES.length, 4);
assert.equal(KARTS.length, 8);
assert.equal(ITEMS.length, 6);
const seen = new Set();
for (let n = 1; n <= TOTAL_RACES; n++) {
  const s = raceSpec(n);
  assert.equal(raceNumber(s.circuit, s.tide, s.kart, s.itemSet), n);
  seen.add(`${s.circuit}/${s.tide}/${s.kart}/${s.itemSet}`);
}
assert.equal(seen.size, 4608);

// Every circuit: deterministic, closed spline, channel cuts a real
// span of the lap and its midpoint sits off the tarmac.
for (let i = 0; i < 24; i++) {
  const a = buildCircuit(i);
  const b = buildCircuit(i);
  assert.deepEqual(a.samples[100], b.samples[100], `circuit ${i} deterministic`);
  assert.equal(a.count, 720);
  assert.ok(a.span > 100 && a.span < 180, `circuit ${i} channel span ${a.span}`);
  const mid = a.channel[20];
  const surf = surfaceAt(a, mid.x, mid.y, a.entry);
  assert.equal(surf.kind, 'channel', `circuit ${i} channel midpoint is channel`);
  assert.ok(channelDistance(a, mid.x, mid.y).dist < 5);
  assert.equal(a.itemRows.length, 5);
}

// Tide cycle: one state per lap, wrapping through all four.
assert.equal(tideForLap(0, 1).id, 'low');
assert.equal(tideForLap(0, 2).id, 'rising');
assert.equal(tideForLap(0, 3).id, 'high');
assert.equal(tideForLap(0, 4).id, 'falling');
assert.equal(tideForLap(0, 5).id, 'low');
assert.equal(TIDES.filter((t) => t.open).length, 3);
assert.ok(TIDES[2].speed > TIDES[1].speed && TIDES[2].grip < TIDES[1].grip,
  'high tide is faster and slippier than rising');

// Comeback weights: last place draws magnet/bomb far more than leader.
const lead = itemWeights(1), last = itemWeights(8);
assert.ok(last[3] > lead[3] * 5, 'magnet favours last place');
assert.ok(lead[1] > last[1], 'shield favours the leader');

// Items do what they say.
{
  const race = newRace({ circuit: 0, startTide: 1 });
  race.phase = 'racing';
  const me = player(race);
  me.item = 'boost'; useItem(race, me);
  assert.ok(me.boostT > 1 && me.item === null);
  me.item = 'shield'; useItem(race, me);
  assert.equal(spinKart(race, me, 'test'), false, 'shield blocks exactly once');
  assert.equal(me.shield, false);
  assert.equal(spinKart(race, me, 'test'), true, 'second hit spins');
  me.spinT = 0;
  me.hull = 20; me.item = 'repair'; useItem(race, me);
  assert.equal(me.hull, me.spec.hull);
  me.item = 'oil'; useItem(race, me);
  assert.equal(race.slicks.length, 1);
  me.item = 'bomb'; useItem(race, me);
  assert.equal(race.bombs.length, 1);
  me.item = 'magnet'; useItem(race, me);
  assert.ok(me.towT > 2);
}

// Grid: 8 karts, distinct colours, player among them, all behind line.
{
  const race = newRace({ circuit: 3, startTide: 0 });
  assert.equal(race.karts.length, 8);
  assert.equal(new Set(race.karts.map((k) => k.spec.color)).size, 8);
  assert.ok(race.karts.every((k) => k.totalProg < 0));
  assert.equal(race.boxes.length, 20);
}

// Full race on autopilot: laps count, tide advances, everyone
// finishes, podium is a permutation of the grid.
{
  const race = newRace({ circuit: 2, startTide: 0, seed: 11 });
  const dt = 1 / 30;
  let tideEvents = 0;
  for (let i = 0; i < 40000 && race.finishOrder.length < 8; i++) {
    step(race, autopilot(race, player(race), dt), dt);
    tideEvents += race.events.filter((e) => e.type === 'tide').length;
  }
  assert.equal(race.finishOrder.length, 8, 'all 8 karts finish');
  assert.ok(tideEvents >= 2, `tide gate moved ${tideEvents} times`);
  assert.equal(race.leaderLap, LAPS);
  const rows = podium(race);
  assert.equal(new Set(rows.map((k) => k.specIdx)).size, 8);
  assert.ok(rows.every((k) => k.finished && k.finishTime > 30));
  assert.ok(player(race).lap >= LAPS);
  console.log(`full race: winner ${rows[0].spec.name} ${rows[0].finishTime.toFixed(1)}s, ` +
    `player P${player(race).place}, tide moves ${tideEvents}`);
}

// The flooded shortcut is genuinely faster than the sandbar: same
// kart, same throttle, channel surface top speed by tide state.
{
  const dry = newRace({ circuit: 0, startTide: 0 });
  const wet = newRace({ circuit: 0, startTide: 2 });
  assert.equal(dry.tide.open, false);
  assert.equal(wet.tide.open, true);
  assert.ok(wet.tide.speed > dry.tide.speed * 2.5);
}

console.log('tidelock tests: all pass (4,608 races, 24 circuits, tide gate, items, full race)');
