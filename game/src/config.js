// TIDELOCK GP — the sea opens a shortcut every lap, then drowns it
// behind you. 4,608 races = 24 circuits x 4 tide states x 8 karts
// x 6 items. This file is the catalogue every other module reads:
// the 24 seeded circuits, the 4 tide states the gate cycles through,
// the 8 karts on the grid, and the 6 items in the boxes.

export const TOTAL_RACES = 24 * 4 * 8 * 6; // 4,608
export const LAPS = 3;

// 24 circuits. Each seed grows a different island: control points
// around a lagoon, a tide channel cutting one loop, item rows and a
// start grid. Same seed, same circuit, for every player.
export const CIRCUITS = [
  { name: 'Saltmarsh Loop', seed: 1103 },
  { name: 'Brinehook Bay', seed: 2217 },
  { name: 'The Drowned Hairpin', seed: 3301 },
  { name: 'Gullcry Causeway', seed: 4417 },
  { name: 'Lowwater Lanes', seed: 5521 },
  { name: 'The Sinking Straight', seed: 6637 },
  { name: 'Tidepool Terrace', seed: 7741 },
  { name: 'Harbourmaster\'s Folly', seed: 8857 },
  { name: 'Eelgrass Esses', seed: 9961 },
  { name: 'The Vanishing Bridge', seed: 11027 },
  { name: 'Oysterbed Oval', seed: 12113 },
  { name: 'Stormsurge Sprint', seed: 13229 },
  { name: 'The Flooded Chicane', seed: 14341 },
  { name: 'Kelpshadow Cove', seed: 15451 },
  { name: 'Moonpull Mile', seed: 16561 },
  { name: 'The Twice-Drowned Turn', seed: 17671 },
  { name: 'Barnacle Bend', seed: 18781 },
  { name: 'Slackwater Speedway', seed: 19889 },
  { name: 'The Gatekeeper\'s Run', seed: 20999 },
  { name: 'Foamline Falls', seed: 22109 },
  { name: 'The Submerged S', seed: 23221 },
  { name: 'Wrackline Ring', seed: 24331 },
  { name: 'King Tide Circuit', seed: 25441 },
  { name: 'The Last Dry Lap', seed: 26557 },
];

// The 4 tide states. The gate advances one state every lap, so the
// shortcut you took on lap 2 is a sandbar or a river on lap 3.
// speed: how fast the flooded channel carries you. grip: how much
// lateral slide it forgives. open: whether the channel is water at all.
export const TIDES = [
  { id: 'low', name: 'LOW TIDE', open: false, speed: 0.45, grip: 0.55,
    banner: 'TIDE GATE CLOSED — SANDBAR', color: '#e8d9a0' },
  { id: 'rising', name: 'RISING TIDE', open: true, speed: 1.18, grip: 0.42,
    banner: 'TIDE GATE OPEN — FLOODED SHORTCUT', color: '#39c2d7' },
  { id: 'high', name: 'HIGH TIDE', open: true, speed: 1.34, grip: 0.30,
    banner: 'TIDE GATE WIDE OPEN — DEEP WATER, NO GRIP', color: '#1e90ff' },
  { id: 'falling', name: 'FALLING TIDE', open: true, speed: 1.05, grip: 0.50,
    banner: 'TIDE GATE CLOSING — LAST CHANCE THROUGH', color: '#7fd4c1' },
];

export function tideForLap(startTide, lap) {
  return TIDES[(startTide + lap - 1) % TIDES.length];
}

// 8 karts, distinct stats. top: top speed, accel, grip, drift charge
// rate, hull. The player picks one; the other seven are the grid.
export const KARTS = [
  { name: 'YOU', driver: 'You', color: '#ffd23f', accent: '#1b1b2f',
    top: 1.00, accel: 1.00, grip: 1.00, drift: 1.00, hull: 100 },
  { name: 'BRINE', driver: 'Captain Brine', color: '#ef476f', accent: '#ffffff',
    top: 1.04, accel: 0.92, grip: 0.94, drift: 0.90, hull: 110 },
  { name: 'GULL', driver: 'Gully', color: '#f4f6f8', accent: '#118ab2',
    top: 0.97, accel: 1.10, grip: 1.06, drift: 1.05, hull: 90 },
  { name: 'KELP', driver: 'Kelpie', color: '#06d6a0', accent: '#073b2e',
    top: 0.99, accel: 1.02, grip: 1.12, drift: 1.15, hull: 95 },
  { name: 'CORAL', driver: 'Coral', color: '#ff8fa3', accent: '#5c164e',
    top: 1.02, accel: 0.98, grip: 0.98, drift: 1.10, hull: 100 },
  { name: 'ANCHOR', driver: 'Old Anchor', color: '#4361ee', accent: '#ffd23f',
    top: 1.06, accel: 0.86, grip: 0.90, drift: 0.82, hull: 130 },
  { name: 'FOAM', driver: 'Foamy', color: '#a8dadc', accent: '#1d3557',
    top: 0.96, accel: 1.14, grip: 1.04, drift: 1.00, hull: 85 },
  { name: 'WRECK', driver: 'Wrecker', color: '#8338ec', accent: '#ffbe0b',
    top: 1.03, accel: 1.00, grip: 0.92, drift: 0.95, hull: 115 },
];

// 6 items. weight(place) shapes comeback odds: trailing karts draw
// the heavy help, the leader draws mostly a shield and hope.
export const ITEMS = [
  { id: 'boost', name: 'TAILWIND BOOST', icon: '»', color: '#ffd23f',
    blurb: 'a gust shoves you forward' },
  { id: 'shield', name: 'SHELL SHIELD', icon: '◉', color: '#a8dadc',
    blurb: 'blocks one hit, exactly once' },
  { id: 'oil', name: 'OIL SLICK', icon: '●', color: '#22223b',
    blurb: 'dropped behind you; spins the next kart' },
  { id: 'magnet', name: 'MAGNET TOW', icon: '🧲', color: '#ef476f',
    blurb: 'winches you toward the kart ahead' },
  { id: 'bomb', name: 'TIDE BOMB', icon: '✸', color: '#118ab2',
    blurb: 'lobbed ahead; splash spins a whole pack' },
  { id: 'repair', name: 'DRYDOCK REPAIR', icon: '✚', color: '#06d6a0',
    blurb: 'full hull and a shove of speed' },
];

export function itemWeights(place) {
  // place 1..8. Leader: shield/boost. Last: magnet, bomb, repair.
  const t = (place - 1) / 7;
  return [
    3 - 1.5 * t,          // boost
    4 - 2.5 * t,          // shield
    2 + 1.0 * t,          // oil
    0.4 + 4.5 * t,        // magnet
    0.3 + 3.5 * t,        // bomb
    0.5 + 3.0 * t,        // repair
  ];
}

// Race n of 4,608 decodes to one circuit/tide/kart/item-set combo
// and back, so race 3,611 is the same race for every player.
export function raceSpec(n) {
  const i = ((n - 1) % TOTAL_RACES + TOTAL_RACES) % TOTAL_RACES;
  return {
    circuit: Math.floor(i / (4 * 8 * 6)) % 24,
    tide: Math.floor(i / (8 * 6)) % 4,
    kart: Math.floor(i / 6) % 8,
    itemSet: i % 6,
  };
}

export function raceNumber(circuit, tide, kart, itemSet) {
  return circuit * 4 * 8 * 6 + tide * 8 * 6 + kart * 6 + itemSet + 1;
}
