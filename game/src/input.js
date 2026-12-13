// Pointer and keyboard input, in the game's fixed 1280x720 logical coordinates. The renderer
// owns the canvas-to-logical scale; input only records raw pointer events and lets the caller
// convert, so a window resize never changes the rules.

/** The single source of input state for a frame. */
export const state = {
  x: 0,
  y: 0,
  down: false,
  /** Set for exactly one frame on a fresh press. */
  pressed: false,
  /** Set for exactly one frame on a fresh release. */
  released: false,
  /** Keys held this frame. */
  keys: new Set(),
  /** Set for exactly one frame when a watched key goes down. */
  keyDown: null,
};

const watched = new Set(['Escape', ' ', 'Enter', 'KeyL', 'KeyT']);

let logicalScale = () => 1;

/** Convert a client-space point to the game's logical space. */
export function setScale(scale) {
  logicalScale = scale;
}

/** Whether a pointer button is held anywhere (used to gate casting/reeling). */
export function isDown() {
  return state.down;
}

/** Clear the one-frame edges, called at the end of each frame. */
export function endFrame() {
  state.pressed = false;
  state.released = false;
  state.keyDown = null;
}

export function attach(canvas, scaleOf) {
  setScale(typeof scaleOf === 'function' ? scaleOf : () => scaleOf);
  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width / 1280;
    const sy = rect.height / 720;
    return {
      x: (event.clientX - rect.left) / sx,
      y: (event.clientY - rect.top) / sy,
    };
  };
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    state.x = p.x;
    state.y = p.y;
    state.down = true;
    state.pressed = true;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* no-op */
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    state.x = p.x;
    state.y = p.y;
  });
  const release = (event) => {
    const p = toLogical(event);
    state.x = p.x;
    state.y = p.y;
    state.down = false;
    state.released = true;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    if (watched.has(event.code)) {
      state.keys.add(event.code);
      state.keyDown = event.code;
    }
  });
  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.code);
  });
}
