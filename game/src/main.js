// Boot and the main loop: it sizes the canvas, parses a ?shot= screenshot scene when one is given,
// wires the input, runs the world on a fixed step, plays the sound cues, and hands every frame to
// the renderer. No game rule lives here.

import { FIELD, STEP } from './config.js';
import { attach, endFrame, state as input } from './input.js';
import { draw, PANEL, shopItemsLayout } from './render.js';
import { sfx } from './audio.js';
import { createWorld } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// A screenshot scene, when the page is opened with ?shot=cover&seed=1 and the like.
const query = new URLSearchParams(window.location.search);
const shot = query.get('shot');
const seed = Number(query.get('seed')) || 1;

const world = createWorld(seed);
if (shot) stageShot(shot, world);

// Fit the 1280x720 scene into the window, letterboxed, crisp on high-dpi displays.
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * dpr);
  canvas.height = Math.round(FIELD.height * scale * dpr);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

attach(canvas);

// ---- panel and shop clicks ----
const LEDGER_BTN = { x: FIELD.width - 150, y: 10, w: 56, h: 26 };
const TACKLE_BTN = { x: FIELD.width - 70, y: 10, w: 56, h: 26 };
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function handleClicks(x, y, pressed) {
  if (!pressed) return;
  const panel = world.state.panel;
  if (inRect(x, y, LEDGER_BTN)) {
    world.state.panel = panel === 'ledger' ? 'none' : 'ledger';
    return;
  }
  if (inRect(x, y, TACKLE_BTN)) {
    world.state.panel = panel === 'shop' ? 'none' : 'shop';
    return;
  }
  if (panel === 'shop') {
    for (const track of shopItemsLayout()) {
      for (const item of track.items) {
        if (inRect(x, y, item)) {
          if (world.buy(track.key)) sfx.buy();
          return;
        }
      }
    }
  }
  if (panel !== 'none' && !inRect(x, y, PANEL)) world.state.panel = 'none';
}

// ---- sound cues ----
let prevStage = world.state.cast ? world.state.cast.stage : null;
let reelTimer = 0;
function playStageSounds(dt) {
  const stage = world.state.cast ? world.state.cast.stage : null;
  if (stage !== prevStage) {
    if (prevStage === 'charge' && stage === 'fly') sfx.cast();
    if (prevStage === 'wait' && stage === 'nibble') sfx.nibble();
    if (prevStage === 'nibble' && stage === 'dunk') sfx.dunk();
    if (prevStage === 'dunk' && stage === 'fight') sfx.hook();
    if (prevStage === 'fight' && stage === 'landed') sfx.land();
    if (prevStage === 'fight' && stage === 'snapped') sfx.snap();
    prevStage = stage;
  }
  reelTimer -= dt;
  if (world.state.cast && world.state.cast.stage === 'fight' && input.down && reelTimer <= 0) {
    sfx.reel();
    reelTimer = 0.16;
  }
}

// ---- the loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) || STEP;
  last = now;

  if (!shot) {
    const paused = world.state.panel !== 'none';
    if (input.keyDown === 'Escape') world.state.panel = 'none';
    // A click on a HUD button must not start a cast.
    const onButton = inRect(input.x, input.y, LEDGER_BTN) || inRect(input.x, input.y, TACKLE_BTN);
    const stepInput = { x: input.x, y: input.y, down: input.down, pressed: input.pressed && !onButton };
    if (!paused) world.step(dt, stepInput);
    handleClicks(input.x, input.y, input.pressed);
    playStageSounds(dt);
  }

  draw(ctx, world, input, now / 1000);
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
