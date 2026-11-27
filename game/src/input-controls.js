// Pilot input: mouse steering plus keyboard throttle and trim.
export function createPilotInput(canvas) {
  const input = {
    keys: new Set(), mouseX: 0, mouseY: 0, mouseSeen: false,
    pitch: 0, roll: 0, throttleDelta: 0, restartPressed: false,
    sortiePressed: 0, cameraPressed: false,
  };
  window.addEventListener('keydown', (event) => {
    input.keys.add(event.code);
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyC') input.cameraPressed = true;
    if (event.code.startsWith('Digit')) input.sortiePressed = Number(event.code.slice(5));
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseSeen = true;
  });
  return input;
}

export function readPilotInput(input) {
  const keys = input.keys;
  let pitch = 0, roll = 0, throttleDelta = 0;
  if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
  if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Equal')) throttleDelta += 1;
  if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('Minus')) throttleDelta -= 1;
  if (keys.has('Space')) throttleDelta -= 1.6;
  if (pitch === 0 && roll === 0 && input.mouseSeen) {
    roll = clampDeadZone(input.mouseX * 1.25);
    pitch = clampDeadZone(-input.mouseY * 1.15);
  }
  input.pitch = pitch; input.roll = roll; input.throttleDelta = throttleDelta;
  return input;
}

export function consumePilotButtons(input) {
  const pressed = {
    restart: input.restartPressed,
    sortie: input.sortiePressed,
    camera: input.cameraPressed,
  };
  input.restartPressed = false; input.sortiePressed = 0; input.cameraPressed = false;
  return pressed;
}

function clampDeadZone(value) {
  if (Math.abs(value) < 0.08) return 0;
  return Math.max(-1, Math.min(1, value));
}
