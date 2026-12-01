// Keyboard and mouse state, read once per frame. Mouse coordinates are kept in canvas pixels,
// whatever size the page has scaled the canvas to.

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, down: false, clicked: false, rightClicked: false, wheel: 0 };

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!down.has(k)) pressed.add(k);
    down.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => down.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => down.clear());

  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (e) => {
    toCanvas(e);
    canvas.focus();
    if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
    if (e.button === 2) mouse.rightClicked = true;
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });

  return {
    mouse,
    isDown: (...keys) => keys.some((k) => down.has(k)),
    wasPressed: (...keys) => keys.some((k) => pressed.has(k)),
    /** Movement as a unit-or-zero vector from WASD or the arrow keys. */
    moveAxis() {
      let x = 0;
      let y = 0;
      if (down.has('a') || down.has('arrowleft')) x -= 1;
      if (down.has('d') || down.has('arrowright')) x += 1;
      if (down.has('w') || down.has('arrowup')) y -= 1;
      if (down.has('s') || down.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, moving: x !== 0 || y !== 0 };
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
      mouse.rightClicked = false;
      mouse.wheel = 0;
    },
  };
}
