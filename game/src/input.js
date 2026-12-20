// Keyboard and mouse: W/S throttle, arrows pitch and roll, A/D rudder-lean,
// mouse optional trim. Held keys land in the same {pitch, roll, throttle}
// shape the flight model eats.

const keys = Object.create(null);
export const mouse = { x: 0, y: 0, down: false };
export let lastKey = null;

export function attachInput(canvas) {
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
  });
  window.addEventListener('mousedown', (e) => { mouse.down = true; e.preventDefault(); });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}

export function readInput() {
  const pitch = (keys['ArrowUp'] || keys['KeyW'] ? -1 : 0) + (keys['ArrowDown'] || keys['KeyS'] ? 1 : 0);
  const roll = (keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0);
  const throttle = (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0) - (keys['ControlLeft'] || keys['KeyC'] ? 1 : 0);
  return { pitch, roll, throttle };
}

export function isDown(code) {
  return !!keys[code];
}
