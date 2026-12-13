// The screenshot scenes behind ?shot=cover|cast|land|ledger. Each one drives the real world
// forward (or sets it to a representative state for the ledger) so the frame is what the game
// really renders, and the same seed always stages the same scene.

import { LINES, LURES, RODS, SPECIES, STEP } from './config.js';
import { createWorld } from './world.js';

/** Run the world for up to maxSec with a controller, stopping early when stopAt returns true. */
function run(world, controller, stopAt, maxSec = 60) {
  let prev = false;
  const n = Math.round(maxSec / STEP);
  for (let i = 0; i < n; i += 1) {
    const c = controller(world);
    world.step(STEP, { x: c.x, y: c.y, down: c.down, pressed: c.down && !prev });
    prev = c.down;
    if (stopAt && stopAt(world)) return;
  }
}

/** Give the shot worlds a mid-tier rig, so casts reach further and the catch is a worthy fish. */
function equip(world) {
  world.state.gear = { rod: 1, line: 1, lure: 1 };
  world.state.spent = RODS[1].cost + LINES[1].cost + LURES[1].cost;
}

/** A controller that aims, charges, casts, sets the hook and fights to the landing. */
function catchController(ax, ay) {
  return (world) => {
    const st = world.state.cast;
    if (!st) return { x: ax, y: ay, down: true };
    switch (st.stage) {
      case 'idle': return { x: ax, y: ay, down: true };
      case 'charge': return { x: ax, y: ay, down: st.power < 0.92 };
      case 'dunk': return { x: ax, y: ay, down: true };
      case 'fight': return { x: ax, y: ay, down: st.pull < 0.45 };
      default: return { x: ax, y: ay, down: false };
    }
  };
}

/** Stage the named scene on a freshly seeded world. */
export function stageShot(name, world) {
  equip(world);

  if (name === 'cast') {
    // A charged cast aimed out over the drop-off: reticle, spot label and power meter showing.
    run(world, () => ({ x: 990, y: 440, down: true }), (w) => w.state.cast.stage === 'charge' && w.state.cast.power >= 0.8, 4);
    return;
  }
  if (name === 'land') {
    // A fish landed: species, weight and value on the banner, the catch counted.
    run(world, catchController(990, 440), (w) => w.state.cast.stage === 'landed', 90);
    return;
  }
  if (name === 'ledger') {
    // A full morning, opened to the day's ledger.
    const day = world.state;
    const catches = [
      { id: 'bluegill', clock: 5 * 60 + 50, kg: 0.5 },
      { id: 'perch', clock: 6 * 60 + 40, kg: 0.9 },
      { id: 'bass', clock: 7 * 60 + 30, kg: 1.6 },
      { id: 'brown', clock: 8 * 60 + 40, kg: 2.3 },
      { id: 'pike', clock: 9 * 60 + 50, kg: 4.4 },
    ];
    for (const c of catches) {
      const sp = SPECIES.find((s) => s.id === c.id);
      const value = Math.round(c.kg * sp.valuePerKg * 10) / 10;
      day.earned += value;
      day.ledger.push({ clock: c.clock, species: c.id, name: sp.name, kg: c.kg, value });
    }
    day.clock = 10 * 60 + 10;
    day.panel = 'ledger';
    return;
  }
  // Default (and 'cover'): a fish on the line, mid-fight, the line under tension.
  run(
    world,
    (w) => {
      const st = w.state.cast;
      if (!st) return { x: 990, y: 440, down: true };
      switch (st.stage) {
        case 'idle': return { x: 990, y: 440, down: true };
        case 'charge': return { x: 990, y: 440, down: st.power < 0.92 };
        case 'dunk': return { x: 990, y: 440, down: true };
        case 'fight': return { x: 990, y: 440, down: true }; // reel hard to raise the line
        default: return { x: 990, y: 440, down: false };
      }
    },
    (w) => w.state.cast.stage === 'fight' && w.state.cast.tension >= 0.5,
    90,
  );
}

export { createWorld };
