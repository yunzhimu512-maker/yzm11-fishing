// The fishing simulation: one fixed-step world that runs the whole cast → bite → hook → fight →
// land loop, plus the day's clock, the catch ledger and the tackle shop. It holds no drawing and
// no input listeners: main.js feeds it a step and the input for the frame, and the renderer reads
// its state. Everything is seeded, so the screenshot scenes play out the same way every run.

import {
  BITE, CAST, CASTING, DAY, FIGHT, LINES, LURES, RODS, SCENE, SPECIES, SPOTS,
} from './config.js';
import { floatBetween, mulberry32, pickWeighted } from './random.js';

/** The time-of-day phase (dawn | day | dusk) a clock value falls in. */
export function phaseOf(clock) {
  const span = DAY.end - DAY.start;
  const frac = Math.min(1, Math.max(0, (clock - DAY.start) / span));
  if (frac < 0.33) return 'dawn';
  if (frac < 0.74) return 'day';
  return 'dusk';
}

/** The spot whose water band holds an x position. */
export function spotAt(x) {
  for (const spot of SPOTS) if (x >= spot.x0 && x < spot.x1) return spot;
  return SPOTS[SPOTS.length - 1];
}

/** "05:40" for a clock value in minutes since midnight. */
export function clockText(clock) {
  const m = Math.floor(clock);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createWorld(seed = 1) {
  const rand = mulberry32(seed);
  const state = {
    clock: DAY.startClock,
    earned: 0,
    spent: 0,
    ledger: [],
    gear: { rod: 0, line: 0, lure: 0 },
    panel: 'none', // 'none' | 'ledger' | 'shop'
    cast: null,
  };

  const world = {
    state,
    rand,

    phase() {
      return phaseOf(state.clock);
    },
    rod() {
      return RODS[state.gear.rod];
    },
    line() {
      return LINES[state.gear.line];
    },
    lure() {
      return LURES[state.gear.lure];
    },
    cash() {
      return state.earned - state.spent;
    },
    /** The spot the current cast landed in (or would land in). */
    spot() {
      return spotAt(state.cast ? state.cast.target.x : SCENE.rodTipX + 40);
    },
    /** The next tier of a gear track (rod, line or lure), or null at the top. */
    nextTier(track) {
      const list = track === 'rod' ? RODS : track === 'line' ? LINES : LURES;
      const index = state.gear[track];
      return index + 1 < list.length ? list[index + 1] : null;
    },
    /** Buy the next tier of a track with today's earnings; true when it went through. */
    buy(track) {
      const next = world.nextTier(track);
      if (!next) return false;
      if (world.cash() < next.cost) return false;
      state.spent += next.cost;
      state.gear[track] += 1;
      return true;
    },

    step(dt, input) {
      const st = state;
      st.clock = Math.min(DAY.end, st.clock + dt * DAY.minutePerSecond);
      const phase = phaseOf(st.clock);
      if (!st.cast) st.cast = newCast();
      const cast = st.cast;

      const aimX = clamp(input.x, CAST.x0, CAST.x1);
      const aimY = clamp(input.y, CAST.y0, CAST.y1);
      const pressing = input.down;
      const pressed = input.pressed;

      switch (cast.stage) {
        case 'idle': {
          cast.aim = landingFor(aimX, aimY, cast.power);
          if (pressed) {
            cast.stage = 'charge';
            cast.power = 0;
          }
          break;
        }
        case 'charge': {
          cast.power = Math.min(1, cast.power + CASTING.powerChargePerSec * dt);
          cast.aim = landingFor(aimX, aimY, cast.power);
          if (!pressing) {
            cast.target = drift(landingFor(aimX, aimY, cast.power), cast.power);
            cast.bobber = { x: SCENE.rodTipX, y: SCENE.rodTipY };
            cast.flyT = 0;
            cast.stage = 'fly';
          }
          break;
        }
        case 'fly': {
          cast.flyT = Math.min(1, cast.flyT + dt / CASTING.flySeconds);
          const t = cast.flyT;
          cast.bobber.x = SCENE.rodTipX + (cast.target.x - SCENE.rodTipX) * t;
          cast.bobber.y = SCENE.rodTipY + (cast.target.y - SCENE.rodTipY) * t - Math.sin(t * Math.PI) * 130;
          if (t >= 1) {
            cast.bobber.x = cast.target.x;
            cast.bobber.y = cast.target.y;
            cast.stage = 'wait';
            cast.waitT = Math.max(0.5, BITE.baseWait + floatBetween(rand, 0, BITE.waitJitter) - BITE.lureDelay[world.lure().lureLevel]);
          }
          break;
        }
        case 'wait': {
          cast.bobber.y = cast.target.y + Math.sin(state.clock * 0.055 + cast.target.x) * 2.2;
          cast.waitT -= dt;
          if (cast.waitT <= 0) {
            cast.species = chooseSpecies(phase, world.spot());
            cast.stage = 'nibble';
            cast.nibbleIx = 0;
            cast.nibbleT = BITE.nibbleInterval;
          }
          break;
        }
        case 'nibble': {
          cast.nibbleT -= dt;
          if (cast.nibbleT <= 0) {
            cast.nibbleIx += 1;
            if (cast.nibbleIx >= BITE.nibbleCount) {
              cast.stage = 'dunk';
              cast.dunkT = BITE.dunkSeconds;
            } else {
              cast.nibbleT = BITE.nibbleInterval;
            }
          }
          break;
        }
        case 'dunk': {
          cast.dunkT -= dt;
          if (pressed) {
            startFight(cast);
          } else if (cast.dunkT <= 0) {
            cast.stage = 'idle';
            cast.power = 0;
          }
          break;
        }
        case 'fight': {
          stepFight(cast, pressing, dt);
          break;
        }
        case 'landed':
        case 'snapped': {
          cast.bannerT -= dt;
          if (cast.bannerT <= 0) {
            cast.stage = 'idle';
            cast.power = 0;
            cast.bobber = { x: SCENE.rodTipX, y: SCENE.rodTipY };
          }
          break;
        }
      }
    },
  };

  function newCast() {
    return {
      stage: 'idle',
      power: 0,
      aim: { x: 620, y: 470 },
      target: { x: 620, y: 470 },
      bobber: { x: SCENE.rodTipX, y: SCENE.rodTipY },
      flyT: 0,
      waitT: 0,
      nibbleIx: 0,
      nibbleT: 0,
      dunkT: 0,
      species: null,
      kg: 0,
      value: 0,
      distance: 1,
      tension: 0,
      stamina: 1,
      pull: 0,
      pullMode: 'rest',
      pullT: 0,
      bannerT: 0,
    };
  }

  /** Where a cast aimed at (ax, ay) with the given charge would land. */
  function landingFor(ax, ay, power) {
    const range = CASTING.rangeMax * world.rod().castRange;
    const throwDist = Math.max(CASTING.minPower, power) * range;
    let dx = ax - SCENE.rodTipX;
    let dy = ay - SCENE.rodTipY;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    if (dx < 0.12) dx = 0.12;
    if (dy < 0.22) dy = 0.22;
    const nl = Math.hypot(dx, dy) || 1;
    dx /= nl;
    dy /= nl;
    return {
      x: clamp(SCENE.rodTipX + dx * throwDist, CAST.x0, CAST.x1),
      y: clamp(SCENE.rodTipY + dy * throwDist, CAST.y0, CAST.y1),
    };
  }

  /** A weak cast drifts off its aimed spot. */
  function drift(target, power) {
    if (power >= CASTING.steadyPower) return { x: target.x, y: target.y };
    const s = CASTING.scatterPerMiss * (1 - power / CASTING.steadyPower);
    return {
      x: clamp(target.x + floatBetween(rand, -s, s), CAST.x0, CAST.x1),
      y: clamp(target.y + floatBetween(rand, -s * 0.4, s * 0.4), CAST.y0, CAST.y1),
    };
  }

  /** The fish that bites now, given the time of day and the spot the lure sits in. */
  function chooseSpecies(phase, spot) {
    const lureLevel = world.lure().lureLevel;
    const exponent = 1 / (1 + lureLevel * 0.9);
    const items = [];
    for (const sp of SPECIES) {
      if (!sp.spots.includes(spot.id) || !sp.times.includes(phase)) continue;
      items.push([sp, Math.pow(sp.rarity, exponent)]);
    }
    if (items.length === 0) {
      for (const sp of SPECIES) {
        if (sp.spots.includes(spot.id)) items.push([sp, sp.rarity]);
      }
    }
    return pickWeighted(rand, items);
  }

  function startFight(cast) {
    const sp = cast.species;
    cast.kg = floatBetween(rand, sp.minKg, sp.maxKg);
    cast.value = Math.round(cast.kg * sp.valuePerKg * 10) / 10;
    cast.stage = 'fight';
    cast.distance = 1;
    cast.tension = 0;
    cast.stamina = 1;
    cast.pull = 0;
    cast.pullMode = 'rest';
    cast.pullT = floatBetween(rand, 0.3, 0.8);
  }

  function stepFight(cast, pressing, dt) {
    cast.pullT -= dt;
    if (cast.pullT <= 0) {
      if (cast.pullMode === 'rest') {
        cast.pullMode = 'pull';
        cast.pullT = floatBetween(rand, 0.5, 1.3);
      } else {
        cast.pullMode = 'rest';
        cast.pullT = floatBetween(rand, 0.5, 1.1);
      }
    }
    const target = cast.pullMode === 'pull' ? 0.5 + 0.5 * cast.stamina : 0.06;
    cast.pull += (target - cast.pull) * Math.min(1, dt * 6);

    if (pressing) {
      cast.distance -= FIGHT.reelPerSec * dt;
      cast.tension += FIGHT.tensionPerSec * cast.pull * dt;
    } else {
      cast.tension -= FIGHT.relaxPerSec * dt;
      if (cast.pullMode === 'pull') cast.distance += FIGHT.runPerSec * cast.pull * dt;
    }
    if (cast.pullMode === 'pull') cast.stamina -= FIGHT.staminaDrain * dt;
    else cast.stamina += FIGHT.staminaRecover * dt;

    cast.distance = clamp(cast.distance, 0, 1);
    cast.tension = clamp(cast.tension, 0, 1);
    cast.stamina = clamp(cast.stamina, 0, 1);

    // The bobber tracks the fish: closer to the dock as you reel, thrashed and pulled under by the fight.
    cast.bobber.x = SCENE.rodTipX + (cast.target.x - SCENE.rodTipX) * (0.1 + 0.9 * cast.distance);
    const thrash = 6 + cast.pull * 14 + cast.tension * 10;
    cast.bobber.y = cast.target.y - thrash * 0.5 - Math.sin(state.clock * 0.4 + cast.pull * 5) * thrash;

    if (cast.tension >= world.line().tolerance) {
      cast.stage = 'snapped';
      cast.bannerT = 2.0;
      return;
    }
    if (cast.distance <= FIGHT.landDistance && cast.stamina <= FIGHT.liftStamina) {
      state.earned += cast.value;
      state.ledger.push({
        clock: state.clock,
        species: cast.species.id,
        name: cast.species.name,
        kg: cast.kg,
        value: cast.value,
      });
      cast.stage = 'landed';
      cast.bannerT = 2.6;
    }
  }

  return world;
}
