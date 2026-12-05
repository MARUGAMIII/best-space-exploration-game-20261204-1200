// Keyboard and mouse input, translated into plain flags the ship and menus read.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 640,
    mouseY: 300,
    mouseDown: false,
    clicked: false,
    wheelDelta: 0,
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.wheelDelta += Math.sign(event.deltaY);
  }, { passive: false });
  input.down = (...names) => names.some((name) => input.keys.has(name));
  input.hit = (...names) => names.some((name) => input.pressed.has(name));
  input.endFrame = () => {
    input.pressed.clear();
    input.clicked = false;
    input.wheelDelta = 0;
  };
  return input;
}
