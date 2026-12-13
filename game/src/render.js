// Everything Stillwater draws: the sky and water, the dock and the angler, the line and bobber,
// the fish, the HUD, the ledger and the shop. It reads the world's state and the frame's input and
// draws the fixed 1280x720 scene; it owns no rules. Each layer is its own function so the file
// reads top to bottom as one scene assembled from named parts.

import { BITE, CAST, CASTING, DAY, FIELD, FONT, LINES, LURES, PALETTE, PHASES, RODS, SCENE, SPECIES } from './config.js';
import { clockText } from './world.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Linear colour blend between two #rrggbb hex strings, t in [0,1]. */
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Where the sun sits in the sky for a clock value; returns {x, y, radius}. */
function sunPosition(clock) {
  const span = DAY.end - DAY.start;
  const frac = clamp((clock - DAY.start) / span, 0, 1);
  return {
    x: 300 + frac * 720,
    y: FIELD.horizon - 60 - Math.sin(frac * Math.PI) * 120,
    radius: 34,
  };
}

export function draw(ctx, world, input, now) {
  const st = world.state;
  const phase = world.phase();
  const pal = PALETTE.phases[phase];
  const cast = st.cast;

  drawSky(ctx, phase, pal, st.clock);
  drawHorizonPines(ctx, pal);
  drawWater(ctx, pal, now, cast, st.clock);
  drawMist(ctx, pal);
  drawShore(ctx, pal);
  drawDock(ctx, pal, now);
  drawAnglerAndRod(ctx, pal, cast, input, world);
  if (cast) drawLineAndBobber(ctx, pal, cast, world, now);
  if (cast && (cast.stage === 'fight' || cast.stage === 'landed')) drawFishOnLine(ctx, cast, now);
  if (cast && (cast.stage === 'idle' || cast.stage === 'charge')) drawAim(ctx, pal, cast, world);
  drawPowerMeter(ctx, pal, cast);
  drawTensionMeter(ctx, pal, cast, world);
  drawHud(ctx, pal, world);
  drawBanner(ctx, pal, cast);
  drawPanel(ctx, pal, world);
}

function drawSky(ctx, phase, pal, clock) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.horizon);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.horizon);

  // A few morning stars while it is still dark.
  if (phase === 'dawn') {
    ctx.fillStyle = 'rgba(240, 244, 248, 0.7)';
    for (let i = 0; i < 26; i += 1) {
      const sx = (i * 137) % FIELD.width;
      const sy = 20 + ((i * 61) % 140);
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(i * 3.1));
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPosition(clock);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.radius * 3);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.4, mix(pal.sun, pal.skyBottom, 0.55));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.horizon);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawHorizonPines(ctx, pal) {
  // Two ranks of pine silhouettes along the far shore, darker and lower against the water.
  ctx.fillStyle = pal.pine;
  ctx.globalAlpha = 0.85;
  for (let rank = 0; rank < 2; rank += 1) {
    const base = FIELD.horizon - 6 + rank * 6;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= FIELD.width + 40; x += 26 + (rank * 7)) {
      const h = 18 + ((x * 13 + rank * 41) % 34);
      ctx.lineTo(x + 10, base - h);
      ctx.lineTo(x + 22, base - h * 0.35);
      ctx.lineTo(x + 34, base);
    }
    ctx.lineTo(FIELD.width, base + 4);
    ctx.lineTo(0, base + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWater(ctx, pal, now, cast, clock) {
  const g = ctx.createLinearGradient(0, FIELD.horizon, 0, FIELD.height);
  g.addColorStop(0, pal.water);
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, FIELD.horizon, FIELD.width, FIELD.height - FIELD.horizon);

  // Sun glint: a soft bright patch under the sun's x, following the sun across the day.
  const sun = sunPosition(clock);
  const glint = ctx.createLinearGradient(0, FIELD.horizon, 0, FIELD.horizon + 180);
  glint.addColorStop(0, pal.waterShine);
  glint.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glint;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(sun.x - 90, FIELD.horizon, 190, 180);
  ctx.globalAlpha = 1;

  // Drifting ripple lines.
  ctx.strokeStyle = pal.waterShine;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 10; i += 1) {
    const y = FIELD.horizon + 30 + i * 46 + Math.sin(now * 0.5 + i) * 5;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 40) {
      const yy = y + Math.sin(x * 0.02 + now * 0.8 + i * 2) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Ripples around the bobber when a cast is out.
  if (cast && (cast.stage === 'wait' || cast.stage === 'nibble' || cast.stage === 'dunk' || cast.stage === 'fight')) {
    ctx.strokeStyle = pal.waterShine;
    for (let r = 0; r < 3; r += 1) {
      const rr = 14 + r * 9 + Math.sin(now * 3 + r) * 2;
      ctx.globalAlpha = 0.5 - r * 0.14;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cast.bobber.x, cast.bobber.y, rr, rr * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawMist(ctx, pal) {
  const g = ctx.createLinearGradient(0, FIELD.horizon - 40, 0, FIELD.horizon + 70);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, pal.mist);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(0, FIELD.horizon - 40, FIELD.width, 110);
  ctx.globalAlpha = 1;
}

function drawShore(ctx, pal) {
  // The near shore on the left, from which the dock reaches out.
  ctx.fillStyle = pal.shore;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.horizon - 30);
  ctx.lineTo(120, FIELD.horizon - 16);
  ctx.lineTo(SCENE.dockX0 + 30, SCENE.deckY + 4);
  ctx.lineTo(0, SCENE.deckY + 40);
  ctx.closePath();
  ctx.fill();
  // Reeds at the near shore.
  ctx.strokeStyle = PALETTE.reedDark;
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i += 1) {
    const x = 24 + i * 16;
    ctx.beginPath();
    ctx.moveTo(x, SCENE.deckY + 26);
    ctx.quadraticCurveTo(x + 4, SCENE.deckY - 14 - (i % 3) * 10, x + 10, SCENE.deckY - 30 - (i % 4) * 8);
    ctx.stroke();
  }
}

function drawDock(ctx, pal, now) {
  // Posts into the water.
  ctx.fillStyle = PALETTE.dockDark;
  for (let x = SCENE.dockX0 + 40; x <= SCENE.dockEndX; x += 84) {
    ctx.fillRect(x - 5, SCENE.deckY + 2, 10, FIELD.height - SCENE.deckY);
  }
  // Deck planks.
  ctx.fillStyle = PALETTE.dock;
  ctx.fillRect(SCENE.dockX0, SCENE.deckY - 8, SCENE.dockEndX - SCENE.dockX0 + 8, 12);
  ctx.strokeStyle = PALETTE.dockDark;
  ctx.lineWidth = 1.5;
  for (let x = SCENE.dockX0 + 30; x <= SCENE.dockEndX; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, SCENE.deckY - 8);
    ctx.lineTo(x, SCENE.deckY + 4);
    ctx.stroke();
  }
  // Faint reflection.
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = PALETTE.dock;
  ctx.fillRect(SCENE.dockX0, SCENE.deckY + 4, SCENE.dockEndX - SCENE.dockX0 + 8, 12);
  ctx.globalAlpha = 1;
}

function drawAnglerAndRod(ctx, pal, cast, input, world) {
  const fx = SCENE.anglerFeetX;
  const fy = SCENE.anglerFeetY;
  // The rod: a line from the angler's hands up to the rod tip, bent toward the aim.
  const aiming = cast && (cast.stage === 'idle' || cast.stage === 'charge');
  const tip = aiming ? aimTip(cast.aim, world) : { x: SCENE.rodTipX, y: SCENE.rodTipY };
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx - 6, fy - 34);
  ctx.quadraticCurveTo(fx + 20, fy - 70, tip.x, tip.y);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#4c4438';
  ctx.beginPath();
  ctx.moveTo(fx - 6, fy - 34);
  ctx.quadraticCurveTo(fx + 20, fy - 70, tip.x, tip.y);
  ctx.stroke();

  // The angler: a bundled-up figure in a hat, facing the water.
  ctx.strokeStyle = PALETTE.angler;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx, fy - 14); // legs
  ctx.lineTo(fx, fy);
  ctx.moveTo(fx - 10, fy); // feet
  ctx.lineTo(fx + 8, fy);
  ctx.stroke();
  ctx.fillStyle = PALETTE.angler;
  ctx.beginPath();
  ctx.arc(fx - 2, fy - 40, 16, 0, Math.PI * 2); // body
  ctx.fill();
  ctx.beginPath();
  ctx.arc(fx - 2, fy - 62, 9, 0, Math.PI * 2); // head
  ctx.fill();
  ctx.fillStyle = PALETTE.anglerHat;
  ctx.beginPath(); // hat brim
  ctx.ellipse(fx - 2, fy - 66, 16, 4, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(fx - 10, fy - 78, 16, 12);
}

/** The rod tip while aiming: a point toward the aimed landing, so the cast points where it goes. */
function aimTip(aim, world) {
  return { x: aim.x, y: aim.y };
}

function drawLineAndBobber(ctx, pal, cast, world, now) {
  const tip = { x: SCENE.rodTipX, y: SCENE.rodTipY };
  const bob = { x: cast.bobber.x, y: cast.bobber.y };
  if (cast.stage === 'idle' || cast.stage === 'landed') return;

  // Sag and tension: a flying line sags in an arc; a fighting line pulls taut.
  const tense = cast.stage === 'fight' ? cast.tension : 0;
  const sag = cast.stage === 'fly' ? 90 : cast.stage === 'fight' ? 60 * (1 - tense) + 10 : 46;
  // The line reads the danger against the line's own tolerance, so a 3 lb and a 10 lb line both
  // go taut and darken in the same way as their break point nears.
  const tol = world.line().tolerance;
  const danger = tol > 0 ? tense / tol : 0;
  const lineColour = danger > 0.85 ? mix(PALETTE.lineIdle, PALETTE.bad, 1) : danger > 0.5 ? mix(PALETTE.lineIdle, PALETTE.bad, (danger - 0.5) / 0.35) : PALETTE.lineIdle;

  ctx.strokeStyle = lineColour;
  ctx.lineWidth = danger > 0.5 ? 2.4 : 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bob.x) / 2, Math.max(tip.y, bob.y) + sag * 0.4, bob.x, bob.y);
  ctx.stroke();

  // The bobber: a red-and-white float. It dips on a nibble, sits low while dunked, and is dragged under in a fight.
  let dy = 0;
  if (cast.stage === 'nibble') dy = cast.nibbleT > BITE.nibbleInterval / 2 ? -5 : -2;
  if (cast.stage === 'dunk' || cast.stage === 'fight') dy = 16 + cast.tension * 10;
  const bx = bob.x;
  const by = bob.y + dy;
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx, by - 2);
  ctx.lineTo(bx, by + 7);
  ctx.stroke();
  ctx.fillStyle = PALETTE.bobber;
  ctx.beginPath();
  ctx.ellipse(bx, by - 6, 7, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bobberTop;
  ctx.beginPath();
  ctx.ellipse(bx, by - 10, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFishOnLine(ctx, cast, now) {
  const sp = cast.species;
  if (!sp) return;
  const len = clamp(38 + cast.kg * 16, 42, 168);
  const thrash = cast.stage === 'fight' ? Math.sin(now * 14 + cast.pull * 9) * (0.3 + cast.pull * 0.7) : 0;
  // Splash ring when it is fighting hard.
  if (cast.pull > 0.3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cast.bobber.x, cast.target.y - 4, 20 + cast.pull * 22, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawFishShape(ctx, cast.bobber.x - len * 0.6, cast.bobber.y - 10, len, sp, true, thrash);
}

/** Draw one fish, nose toward the left, sized by `len` (pixels along its body). */
export function drawFishShape(ctx, x, y, len, sp, facingLeft, angle = 0) {
  const h = len * shapeHeight(sp.shape);
  ctx.save();
  ctx.translate(x + len / 2, y);
  ctx.rotate(angle);
  if (!facingLeft) ctx.scale(-1, 1);

  // Tail.
  ctx.fillStyle = sp.accent;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(-len / 2 - h * 0.34, -h * 0.42);
  ctx.lineTo(-len / 2 - h * 0.28, h * 0.42);
  ctx.closePath();
  ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  bodyGrad.addColorStop(0, sp.color);
  bodyGrad.addColorStop(0.55, sp.belly);
  bodyGrad.addColorStop(1, sp.color);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dorsal fin.
  ctx.fillStyle = sp.accent;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.lineTo(len * 0.1, -h * 0.78);
  ctx.lineTo(len * 0.22, -h * 0.4);
  ctx.closePath();
  ctx.fill();

  // Species markings.
  markings(ctx, sp, len, h);

  // Eye.
  ctx.fillStyle = '#f6f8fa';
  ctx.beginPath();
  ctx.arc(len * 0.28, -h * 0.08, h * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14181c';
  ctx.beginPath();
  ctx.arc(len * 0.3, -h * 0.08, h * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Whiskers for the catfish.
  if (sp.id === 'catfish') {
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(len * 0.42, h * 0.02);
    ctx.quadraticCurveTo(len * 0.6, h * 0.3, len * 0.72, h * 0.34);
    ctx.moveTo(len * 0.42, h * 0.08);
    ctx.quadraticCurveTo(len * 0.56, h * 0.4, len * 0.64, h * 0.48);
    ctx.stroke();
  }

  ctx.restore();
}

function shapeHeight(shape) {
  switch (shape) {
    case 'round': return 0.72;
    case 'stocky': return 0.58;
    case 'wide': return 0.66;
    case 'long': return 0.34;
    case 'slender':
    default: return 0.4;
  }
}

function markings(ctx, sp, len, h) {
  ctx.save();
  clipEllipse(ctx, len, h);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = sp.accent;
  switch (sp.id) {
    case 'perch': {
      for (let i = -2; i <= 2; i += 1) {
        ctx.fillRect(len * 0.02 + i * len * 0.16, -h * 0.34, len * 0.05, h * 0.68);
      }
      break;
    }
    case 'bass': {
      ctx.fillRect(-len * 0.3, -h * 0.02, len * 0.72, h * 0.12);
      break;
    }
    case 'brown': {
      spots(ctx, len, h, 11);
      break;
    }
    case 'rainbow': {
      spots(ctx, len, h, 7);
      ctx.fillStyle = sp.accent;
      ctx.fillRect(-len * 0.4, -h * 0.06, len * 0.86, h * 0.14);
      break;
    }
    case 'walleye': {
      ctx.fillRect(-len * 0.34, h * 0.1, len * 0.74, h * 0.05);
      break;
    }
    case 'pike': {
      spots(ctx, len, h, 8);
      break;
    }
    default: break;
  }
  ctx.restore();
}

function spots(ctx, len, h, count) {
  for (let i = 0; i < count; i += 1) {
    const dx = -len * 0.34 + ((i * 61) % 100) / 100 * len * 0.72;
    const dyy = ((i * 37) % 100) / 100 * h * 0.5 - h * 0.24;
    ctx.beginPath();
    ctx.arc(dx, dyy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function clipEllipse(ctx, len, h) {
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.clip();
}

function drawAim(ctx, pal, cast, world) {
  const range = CASTING.rangeMax * world.rod().castRange;
  // Range arc: how far the current rod can throw.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.arc(SCENE.rodTipX, SCENE.rodTipY, range, -0.1, Math.PI * 0.9);
  ctx.stroke();
  ctx.setLineDash([]);

  const a = cast.aim;
  const spot = world.spot();
  // Reticle.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(a.x, a.y, 5, 0, Math.PI * 2);
  ctx.stroke();
  // Spot label.
  ctx.fillStyle = 'rgba(10, 18, 26, 0.6)';
  const label = spot.label;
  ctx.font = `600 15px ${FONT}`;
  const w = ctx.measureText(label).width + 20;
  roundedRect(ctx, a.x - w / 2, a.y - 44, w, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#eef4f8';
  ctx.textAlign = 'center';
  ctx.fillText(label, a.x, a.y - 27);
  ctx.textAlign = 'left';
}

function drawPowerMeter(ctx, pal, cast) {
  if (!cast || cast.stage !== 'charge') return;
  const x = 46;
  const y = 300;
  const h = 240;
  ctx.fillStyle = 'rgba(10, 18, 26, 0.55)';
  roundedRect(ctx, x, y - 8, 26, h + 16, 13);
  ctx.fill();
  const fillH = cast.power * h;
  const colour = mix(PALETTE.good, PALETTE.warn, cast.power * 0.7);
  ctx.fillStyle = colour;
  roundedRect(ctx, x + 4, y + h - fillH, 18, fillH, 9);
  ctx.fill();
  ctx.fillStyle = '#eef4f8';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('POWER', x + 13, y + h + 26);
  ctx.textAlign = 'left';
}

function drawTensionMeter(ctx, pal, cast, world) {
  if (!cast || cast.stage !== 'fight') return;
  const x = 480;
  const y = 690;
  const w = 320;
  const h = 14;
  ctx.fillStyle = 'rgba(10, 18, 26, 0.55)';
  roundedRect(ctx, x, y, w, h, 7);
  ctx.fill();
  const tol = world.line().tolerance;
  const t = cast.tension;
  const colour = t > tol * 0.85 ? PALETTE.bad : t > tol * 0.6 ? PALETTE.warn : PALETTE.good;
  ctx.fillStyle = colour;
  roundedRect(ctx, x + 2, y + 2, (w - 4) * clamp(t, 0, 1), h - 4, 5);
  ctx.fill();
  // The line's break point.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(x + (w - 4) * tol + 2, y - 2, 2, h + 4);
  ctx.fillStyle = '#eef4f8';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('LINE', x - 44, y + h);
  ctx.fillStyle = t > tol * 0.6 ? '#ffd9c2' : '#cfe0ec';
  ctx.textAlign = 'center';
  ctx.fillText(cast.pullMode === 'pull' ? 'It\'s pulling — ease off' : 'Reel it in', x + w / 2, y + h + 20);
  ctx.textAlign = 'left';
}

function drawHud(ctx, pal, world) {
  const bar = 'rgba(8, 14, 20, 0.5)';
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, FIELD.width, 46);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(FIELD.width, 46);
  ctx.stroke();

  ctx.fillStyle = pal.ink;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('STILLWATER', 22, 31);

  ctx.fillStyle = pal.inkMuted;
  ctx.font = `600 14px ${FONT}`;
  const phaseName = PHASES.indexOf(world.phase());
  ctx.fillText(`${clockText(world.state.clock)} · ${['Dawn', 'Day', 'Dusk'][phaseName]}`, 170, 29);

  // Today's haul, right-aligned before the buttons.
  ctx.textAlign = 'right';
  const haul = `$${world.state.earned.toFixed(1)}`;
  ctx.fillStyle = '#f2c94c';
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText(haul, FIELD.width - 190, 30);
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('today\'s haul', FIELD.width - 190 - ctx.measureText(haul).width - 8, 29);
  ctx.textAlign = 'left';
  drawButton(ctx, FIELD.width - 150, 10, 'Ledger', world.state.panel === 'ledger');
  drawButton(ctx, FIELD.width - 70, 10, 'Tackle', world.state.panel === 'shop');
}

function drawButton(ctx, x, y, label, active) {
  ctx.fillStyle = active ? 'rgba(62, 207, 122, 0.28)' : 'rgba(255,255,255,0.10)';
  roundedRect(ctx, x, y, 56, 26, 8);
  ctx.fill();
  ctx.strokeStyle = active ? PALETTE.good : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#eef4f8';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 28, y + 18);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, pal, cast) {
  if (!cast || (cast.stage !== 'landed' && cast.stage !== 'snapped')) return;
  const landed = cast.stage === 'landed';
  const cx = FIELD.width / 2;
  const cy = 300;
  const w = 360;
  const h = 148;
  ctx.fillStyle = 'rgba(12, 20, 28, 0.82)';
  roundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = landed ? PALETTE.good : PALETTE.bad;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  if (landed) {
    drawFishShape(ctx, cx - 150, cy - 4, clamp(46 + cast.kg * 16, 48, 130), cast.species, true);
    ctx.fillStyle = '#eef4f8';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(cast.species.name, cx + 20, cy - 20);
    ctx.fillStyle = '#f2c94c';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText(`${cast.kg.toFixed(1)} kg · $${cast.value.toFixed(1)}`, cx + 20, cy + 6);
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('added to the ledger', cx + 20, cy + 30);
  } else {
    ctx.fillStyle = '#ffd9c2';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('The line snapped', cx, cy - 8);
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('The big one got away. Tie a new hook.', cx, cy + 22);
  }
  ctx.textAlign = 'left';
}

function drawPanel(ctx, pal, world) {
  if (world.state.panel === 'none') return;
  ctx.fillStyle = 'rgba(8, 14, 20, 0.55)';
  ctx.fillRect(0, 46, FIELD.width, FIELD.height - 46);
  const { x, y, w, h } = PANEL;
  ctx.fillStyle = 'rgba(14, 22, 30, 0.96)';
  roundedRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (world.state.panel === 'ledger') drawLedger(ctx, pal, world, x, y, w, h);
  else drawShop(ctx, pal, world, x, y, w, h);
}

function drawLedger(ctx, pal, world, x, y, w, h) {
  ctx.fillStyle = '#eef4f8';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('The Day\'s Ledger', x + 28, y + 44);
  ctx.fillStyle = '#f2c94c';
  ctx.textAlign = 'right';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(`$${world.state.earned.toFixed(1)}`, x + w - 28, y + 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('today\'s worth', x + w - 120, y + 44);

  // Column headers.
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('TIME', x + 30, y + 84);
  ctx.fillText('CATCH', x + 110, y + 84);
  ctx.textAlign = 'right';
  ctx.fillText('WEIGHT', x + 430, y + 84);
  ctx.fillText('VALUE', x + w - 30, y + 84);
  ctx.textAlign = 'left';

  const rows = world.state.ledger.slice(-7).reverse();
  let ry = y + 104;
  if (rows.length === 0) {
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `500 15px ${FONT}`;
    ctx.fillText('Nothing yet. The water is patient.', x + 30, ry + 10);
  }
  for (const entry of rows) {
    ctx.fillStyle = '#eef4f8';
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(clockText(entry.clock), x + 30, ry);
    const sp = SPECIES.find((s) => s.id === entry.species);
    drawFishShape(ctx, x + 130, ry - 6, 34, sp, true);
    ctx.fillText(entry.name, x + 154, ry);
    ctx.textAlign = 'right';
    ctx.fillText(`${entry.kg.toFixed(1)} kg`, x + 430, ry);
    ctx.fillStyle = '#f2c94c';
    ctx.fillText(`$${entry.value.toFixed(1)}`, x + w - 30, ry);
    ctx.textAlign = 'left';
    ry += 46;
  }
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = `500 13px ${FONT}`;
  ctx.fillText('Press Esc or click outside to return to the water.', x + 30, y + h - 24);
}

function drawShop(ctx, pal, world, x, y, w, h) {
  ctx.fillStyle = '#eef4f8';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('The Tackle Shack', x + 28, y + 44);
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`cash $${world.cash().toFixed(1)}`, x + 220, y + 44);

  const layout = shopItemsLayout();
  for (const track of layout) {
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(track.label.toUpperCase(), x + 30, track.titleY);
    for (const item of track.items) {
      const isOwned = item.index <= world.state.gear[track.key];
      const isNext = item.index === world.state.gear[track.key] + 1;
      ctx.fillStyle = isOwned ? 'rgba(62, 207, 122, 0.16)' : 'rgba(255,255,255,0.05)';
      roundedRect(ctx, item.x, item.y, item.w, item.h, 10);
      ctx.fill();
      ctx.strokeStyle = isNext ? PALETTE.good : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = isNext ? 2 : 1;
      ctx.stroke();
      ctx.fillStyle = isOwned ? '#eef4f8' : PALETTE.inkMuted;
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(item.name, item.x + 10, item.y + 22);
      ctx.fillStyle = '#f2c94c';
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(isOwned ? 'owned' : `$${item.cost}`, item.x + 10, item.y + 42);
      if (isOwned) {
        ctx.strokeStyle = PALETTE.good;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(item.x + item.w - 30, item.y + 20);
        ctx.lineTo(item.x + item.w - 24, item.y + 28);
        ctx.lineTo(item.x + item.w - 12, item.y + 12);
        ctx.stroke();
      }
    }
  }

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = `500 13px ${FONT}`;
  ctx.fillText('A better rod throws farther, a heavier line takes more strain, a finer lure tempts rarer fish.', x + 28, y + h - 40);
  ctx.fillText('Press Esc or click outside to return to the water.', x + 28, y + h - 22);
}

/** The ledger/shop card's rectangle, shared with main.js for hit-testing. */
export const PANEL = { x: 340, y: 90, w: 600, h: 540 };

const SHOP_TRACKS = [
  { key: 'rod', label: 'Rod', list: RODS },
  { key: 'line', label: 'Line', list: LINES },
  { key: 'lure', label: 'Lure', list: LURES },
];

/** The tackle shop's item rectangles, so the renderer and the click handler agree on the layout. */
export function shopItemsLayout() {
  const tracks = [];
  let ry = PANEL.y + 86;
  for (const track of SHOP_TRACKS) {
    const itemW = (PANEL.w - 60) / track.list.length;
    const items = track.list.map((item, index) => ({
      index,
      name: item.name,
      cost: item.cost,
      x: PANEL.x + 30 + index * itemW,
      y: ry + 10,
      w: itemW - 12,
      h: 62,
    }));
    tracks.push({ key: track.key, label: track.label, titleY: ry, items });
    ry += 80 + 20;
  }
  return tracks;
}
