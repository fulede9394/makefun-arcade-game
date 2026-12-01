// Keyboard + mouse input for Ember Courier. Arrow keys / WASD steer the
// skiff, the mouse steers it too (the ship chases the pointer), Space or a
// click starts the run and R restarts instantly after a game over.
export function createCourierInput(canvas) {
  const held = new Set();
  const pointer = { x: 480, y: 420, active: false };
  let pressedSpace = false;
  let pressedRestart = false;
  let pressedClick = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (key === ' ') pressedSpace = true;
    if (key === 'r' || key === 'R') pressedRestart = true;
    held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(keyName(event));
  });

  function trackPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 960;
    pointer.y = ((clientY - rect.top) / rect.height) * 540;
    pointer.active = true;
  }
  canvas.addEventListener('pointermove', (event) => trackPointer(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    trackPointer(event.clientX, event.clientY);
    pressedClick = true;
  });

  // Steering intent this frame: -1..1 on each axis, from keys or the mouse.
  function steerDirection() {
    let dx = 0;
    let dy = 0;
    if (held.has('arrowleft') || held.has('a')) dx -= 1;
    if (held.has('arrowright') || held.has('d')) dx += 1;
    if (held.has('arrowup') || held.has('w')) dy -= 1;
    if (held.has('arrowdown') || held.has('s')) dy += 1;
    if (dx !== 0 || dy !== 0) return { dx, dy, byMouse: false };
    return { dx: 0, dy: 0, byMouse: pointer.active, pointerX: pointer.x, pointerY: pointer.y };
  }

  function consumeStartPress() {
    const pressed = pressedSpace || pressedClick;
    pressedSpace = false;
    pressedClick = false;
    return pressed;
  }

  function consumeRestartPress() {
    const pressed = pressedRestart || pressedClick;
    pressedRestart = false;
    pressedClick = false;
    return pressed;
  }

  return { steerDirection, consumeStartPress, consumeRestartPress };
}
