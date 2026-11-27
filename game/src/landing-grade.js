// Touchdown judgement: reads speed, sink rate and alignment as one verdict.
import { isOnRunway } from './terrain-world.js';

export const SMOOTH_SINK_MS = 1.6;
export const HARD_SINK_MS = 3.4;
export const CRASH_SINK_MS = 5.2;

export function gradeTouchdown(plane) {
  const sink = Math.max(0, -plane.verticalSpeedMs);
  const onRunway = isOnRunway(plane.x, plane.z);
  const aligned = Math.abs(Math.sin(plane.heading)) < 0.35;
  const level = Math.abs(plane.roll) < 0.28;
  if (!onRunway || sink > CRASH_SINK_MS || plane.speedKts > 165 || !level) {
    return { grade: 'CRASH', score: 0, damage: 100, landed: false };
  }
  if (sink <= SMOOTH_SINK_MS && plane.speedKts <= 105 && aligned) {
    return { grade: 'SMOOTH LANDING', score: 600, damage: 0, landed: true };
  }
  if (sink <= HARD_SINK_MS && plane.speedKts <= 135) {
    return { grade: 'GOOD LANDING', score: 350, damage: 6, landed: true };
  }
  return { grade: 'HARD LANDING', score: 120, damage: 22, landed: true };
}

export function landingBannerText(verdict) {
  if (verdict.grade === 'CRASH') return 'CRASH — press R to fly again';
  return `${verdict.grade}  +${verdict.score} — refuelled, press R for another sortie`;
}
