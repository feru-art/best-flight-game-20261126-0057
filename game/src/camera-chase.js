// Chase camera and the world-to-screen projection every renderer shares.
export function createChaseCamera() {
  return { x: 0, y: 160, z: -40, yaw: 0, pitch: 0, roll: 0, fovDegrees: 62, mode: 'chase' };
}

export function updateChaseCamera(camera, plane, dt) {
  const speedStretch = Math.max(0, plane.speedKts - 120) * 0.05;
  camera.fovDegrees = 60 + Math.min(10, speedStretch);
  const back = camera.mode === 'cockpit' ? 1.5 : 15;
  const up = camera.mode === 'cockpit' ? 1.6 : 4.6;
  const targetX = plane.x - Math.sin(plane.heading) * back;
  const targetZ = plane.z - Math.cos(plane.heading) * back;
  const targetY = plane.y + up;
  const blend = Math.min(1, dt * 5.5);
  camera.x += (targetX - camera.x) * blend;
  camera.y += (targetY - camera.y) * blend;
  camera.z += (targetZ - camera.z) * blend;
  camera.yaw = plane.heading;
  camera.pitch = plane.pitch * 0.72 - 0.05;
  camera.roll = plane.roll * 0.38;
}

export function projectPoint(camera, view, point) {
  const basis = cameraBasis(camera);
  const dx = point.x - camera.x, dy = point.y - camera.y, dz = point.z - camera.z;
  const camX = dx * basis.right.x + dy * basis.right.y + dz * basis.right.z;
  const camY = dx * basis.up.x + dy * basis.up.y + dz * basis.up.z;
  const camZ = dx * basis.forward.x + dy * basis.forward.y + dz * basis.forward.z;
  if (camZ < 1.2) return null;
  const focal = (view.height / 2) / Math.tan((camera.fovDegrees * Math.PI / 180) / 2);
  return {
    x: view.width / 2 + (camX / camZ) * focal,
    y: view.height / 2 - (camY / camZ) * focal,
    depth: camZ, scale: focal / camZ,
  };
}

export function cameraBasis(camera) {
  const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
  const forward = { x: sy * cp, y: sp, z: cy * cp };
  let right = { x: cy, y: 0, z: -sy };
  let up = cross(forward, right);
  const cr = Math.cos(camera.roll), sr = Math.sin(camera.roll);
  const rolledRight = add(scale(right, cr), scale(up, sr));
  const rolledUp = add(scale(up, cr), scale(right, -sr));
  right = rolledRight; up = rolledUp;
  return { forward, right, up };
}

function cross(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function scale(v, s) { return { x: v.x * s, y: v.y * s, z: v.z * s }; }
function add(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
