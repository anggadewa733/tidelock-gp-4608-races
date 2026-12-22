// Keyboard and mouse: arrows/WASD drive, SHIFT or SPACE drifts,
// E or a click spends the item. Menu keys are reported as one-shot
// presses so holding a key never skips three circuits.

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  });
  addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    click = {
      x: (e.clientX - r.left) / r.width * 1280,
      y: (e.clientY - r.top) / r.height * 720,
    };
  });
  return {
    drive() {
      const left = held.has('arrowleft') || held.has('a');
      const right = held.has('arrowright') || held.has('d');
      return {
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        throttle: held.has('arrowup') || held.has('w'),
        brake: held.has('arrowdown') || held.has('s'),
        drift: held.has('shift') || held.has(' '),
        useItem: pressed.has('e') || click !== null,
      };
    },
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    clearFrame() {
      pressed.clear();
      click = null;
    },
  };
}
