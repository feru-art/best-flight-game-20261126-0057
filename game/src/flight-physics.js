// Aircraft motion: throttle, lift, stall and overspeed for one small prop plane.
export const STALL_SPEED_KTS = 54;
export const OVERSPEED_KTS = 205;
export const MAX_SPEED_KTS = 235;
export const KTS_TO_MS = 0.514444;
export const METRES_TO_FEET = 3.28084;

export function createAircraftState(start) {
  return {
    x: start.x, y: start.y, z: start.z,
    heading: start.heading, pitch: 0, roll: 0,
    speedKts: start.speedKts, throttle: start.throttle,
    verticalSpeedMs: 0, stalled: false, overspeed: false,
    onGround: false, crashed: false, landed: false, propPhase: 0,
  };
}

export function updateAircraftPhysics(plane, pilot, handling, dt) {
  if (plane.crashed) { plane.speedKts = 0; return; }
  plane.throttle = clamp(plane.throttle + pilot.throttleDelta * dt * 0.55, 0, 1);
  const targetSpeed = 28 + plane.throttle * (MAX_SPEED_KTS - 28);
  const speedPull = plane.onGround ? 0.5 : 0.32;
  plane.speedKts += (targetSpeed - plane.speedKts) * Math.min(1, speedPull * dt * 2.2);
  plane.speedKts -= Math.sin(plane.pitch) * 26 * dt;
  plane.speedKts = clamp(plane.speedKts, 0, MAX_SPEED_KTS + 30);

  const authority = clamp(plane.speedKts / 95, 0.35, 1.15);
  const targetPitch = pilot.pitch * 0.42 * handling.pitchRate;
  const targetRoll = pilot.roll * 0.95 * handling.rollRate;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 3.4);
  plane.roll += (targetRoll - plane.roll) * Math.min(1, dt * 3.0);

  applyStallAndOverspeed(plane, dt);

  const turnRate = Math.sin(plane.roll) * 0.62 * authority;
  plane.heading = wrapAngle(plane.heading + turnRate * dt);

  const speedMs = plane.speedKts * KTS_TO_MS;
  let climbMs = Math.sin(plane.pitch) * speedMs;
  if (plane.stalled) climbMs -= 7.5;
  if (plane.onGround) climbMs = Math.max(0, climbMs);
  plane.verticalSpeedMs = climbMs;

  plane.x += Math.sin(plane.heading) * speedMs * dt;
  plane.z += Math.cos(plane.heading) * speedMs * dt;
  plane.y += climbMs * dt;
  plane.propPhase = (plane.propPhase + dt * (4 + plane.throttle * 26)) % (Math.PI * 2);
}

export function applyStallAndOverspeed(plane, dt) {
  plane.stalled = !plane.onGround && plane.speedKts < STALL_SPEED_KTS;
  plane.overspeed = plane.speedKts > OVERSPEED_KTS;
  if (plane.stalled) plane.pitch -= dt * 0.55;
  if (plane.overspeed) plane.pitch += Math.sin(plane.propPhase * 3) * dt * 0.05;
}

export function headingDegrees(plane) {
  const deg = plane.heading * 180 / Math.PI;
  return Math.round(((deg % 360) + 360) % 360);
}

export function altitudeFeet(plane) {
  return Math.max(0, Math.round(plane.y * METRES_TO_FEET));
}

function clamp(value, low, high) { return Math.min(high, Math.max(low, value)); }
function wrapAngle(angle) { return Math.atan2(Math.sin(angle), Math.cos(angle)); }
