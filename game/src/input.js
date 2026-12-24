// Keyboard and mouse input: WASD/arrows or hold-the-mouse steering, E to swap vehicle,
// M for the atlas, plus pause, mute and restart. Presses are edge-triggered for menus.
import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, seen: false };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); mouse.down = false; });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.seen = true;
  });
  canvas.addEventListener('pointerdown', (event) => { mouse.down = true; pressed.add('Mouse'); canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointerup', () => { mouse.down = false; });

  const anyHeld = (codes) => codes.some((code) => held.has(code));
  const anyPressed = (codes) => codes.some((code) => pressed.has(code));

  return {
    mouse,
    /** Movement vector: keys win; holding the mouse steers toward the cursor instead. */
    moveVector(centreX, centreY) {
      let x = (anyHeld(KEYS.right) ? 1 : 0) - (anyHeld(KEYS.left) ? 1 : 0);
      let y = (anyHeld(KEYS.down) ? 1 : 0) - (anyHeld(KEYS.up) ? 1 : 0);
      if (x === 0 && y === 0 && mouse.down) {
        const dx = mouse.x - centreX;
        const dy = mouse.y - centreY;
        const length = Math.hypot(dx, dy);
        if (length > 26) { x = dx / length; y = dy / length; }
      }
      const length = Math.hypot(x, y);
      if (length > 1) { x /= length; y /= length; }
      return { x, y, sprint: anyHeld(KEYS.sprint) };
    },
    pressedInteract: () => anyPressed(KEYS.interact),
    pressedMap: () => anyPressed(KEYS.map),
    pressedPause: () => anyPressed(KEYS.pause),
    pressedMute: () => anyPressed(KEYS.mute),
    pressedRestart: () => anyPressed(KEYS.restart),
    pressedConfirm: () => anyPressed(KEYS.confirm) || pressed.has('Mouse'),
    /** Call once per frame after reading presses. */
    endFrame() { pressed.clear(); },
  };
}
