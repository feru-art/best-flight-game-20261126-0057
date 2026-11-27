// Sorties: five named missions over the same island, each with its own goal.
export const SORTIES = [
  {
    name: 'Coast Rings', goal: 'rings', handling: { pitchRate: 1.05, rollRate: 1.1 },
    terrain: { amplitude: 20, ridge: 10, seed: 1.7 },
    palette: { skyTop: '#2e6fc4', skyHorizon: '#bfe3f2', sun: '#fff3c4', water: '#2b7fb8', sand: '#e8d9a0', grassLow: '#69a854', grassHigh: '#4d8a45', fieldA: '#c9b458', fieldB: '#8fae4e', rock: '#8d8578', snow: '#f4f7f5' },
    start: { x: -520, y: 150, z: -80, heading: Math.PI / 2, speedKts: 128, throttle: 0.62 },
    brief: 'Fly the coast rings in order',
  },
  {
    name: 'Alpine Landing', goal: 'landing', handling: { pitchRate: 0.9, rollRate: 0.9 },
    terrain: { amplitude: 34, ridge: 46, seed: 4.2 },
    palette: { skyTop: '#3a6db0', skyHorizon: '#d7e9f4', sun: '#fff8d8', water: '#35779f', sand: '#ddd2a4', grassLow: '#5f9a55', grassHigh: '#497c46', fieldA: '#b7a95c', fieldB: '#7da352', rock: '#7e7668', snow: '#ffffff' },
    start: { x: 0, y: 150, z: -1150, heading: 0, speedKts: 118, throttle: 0.55 },
    brief: 'Land on the home runway, gently',
  },
  {
    name: 'Sunset Drop', goal: 'drop', handling: { pitchRate: 1.0, rollRate: 1.0 },
    terrain: { amplitude: 24, ridge: 18, seed: 2.9 },
    palette: { skyTop: '#4a4f9e', skyHorizon: '#f7b267', sun: '#ffd98a', water: '#4a6fa5', sand: '#e5c184', grassLow: '#7a9a52', grassHigh: '#5d8148', fieldA: '#d9a75a', fieldB: '#a8a04e', rock: '#8a6f5e', snow: '#f6e8dd' },
    start: { x: -700, y: 170, z: 420, heading: Math.PI / 2, speedKts: 135, throttle: 0.66 },
    brief: 'Reach the drop ring before the timer ends',
  },
  {
    name: 'Island Tour', goal: 'tour', handling: { pitchRate: 0.82, rollRate: 0.84 },
    terrain: { amplitude: 27, ridge: 26, seed: 6.1 },
    palette: { skyTop: '#2f7fc2', skyHorizon: '#cdeef5', sun: '#fff3c4', water: '#1f8fb0', sand: '#f0e2ac', grassLow: '#5fae5f', grassHigh: '#43915a', fieldA: '#d3bd5e', fieldB: '#94b957', rock: '#93897b', snow: '#f4f7f5' },
    start: { x: -620, y: 190, z: -620, heading: Math.PI / 4, speedKts: 122, throttle: 0.6 },
    brief: 'Tour every ring, then come home',
  },
  {
    name: 'Dawn Patrol', goal: 'patrol', handling: { pitchRate: 1.12, rollRate: 1.16 },
    terrain: { amplitude: 22, ridge: 14, seed: 8.4 },
    palette: { skyTop: '#5b7fc0', skyHorizon: '#f6cfa5', sun: '#ffe9b0', water: '#3d7fae', sand: '#ead9a8', grassLow: '#6fae56', grassHigh: '#4f8f4b', fieldA: '#cdb45c', fieldB: '#93b04f', rock: '#8d8072', snow: '#f8f2e8' },
    start: { x: 620, y: 165, z: -420, heading: -Math.PI / 2, speedKts: 138, throttle: 0.68 },
    brief: 'Patrol the rings and land before fuel runs low',
  },
];

export function createMission(sortie) {
  const rings = ringCourseFor(sortie.goal);
  return {
    sortieName: sortie.name, goal: sortie.goal, brief: sortie.brief,
    rings, nextRing: 0, ringsFlown: 0, score: 0,
    timeLeft: sortie.goal === 'drop' ? 95 : 0,
    complete: false, message: sortie.brief, messageTimer: 6,
  };
}

export function updateMission(mission, plane, dt) {
  if (mission.messageTimer > 0) mission.messageTimer -= dt;
  if (mission.complete) return;
  if (mission.timeLeft > 0) {
    mission.timeLeft -= dt;
    if (mission.timeLeft <= 0) { mission.message = 'Time up — head home and land'; mission.messageTimer = 5; }
  }
  const ring = mission.rings[mission.nextRing];
  if (!ring) return;
  const distance = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
  if (distance < ring.radius) {
    ring.passed = true;
    mission.nextRing += 1;
    mission.ringsFlown += 1;
    mission.score += 250;
    mission.message = mission.nextRing >= mission.rings.length ? 'Course complete — land on the runway' : `Ring ${mission.ringsFlown} clear  +250`;
    mission.messageTimer = 4;
    if (mission.nextRing >= mission.rings.length && mission.goal !== 'landing') mission.complete = mission.goal === 'drop';
  }
}

export function drawTargetRings(ctx, view, camera, mission, project, elapsed) {
  mission.rings.forEach((ring, index) => {
    if (ring.passed) return;
    const active = index === mission.nextRing;
    const pulse = active ? 1 + Math.sin(elapsed * 4) * 0.04 : 1;
    const points = [];
    for (let i = 0; i <= 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const local = { x: Math.cos(angle) * ring.radius * pulse, y: Math.sin(angle) * ring.radius * pulse };
      const world = {
        x: ring.x + local.x * Math.cos(ring.heading),
        y: ring.y + local.y,
        z: ring.z - local.x * Math.sin(ring.heading),
      };
      const projected = project(camera, view, world);
      if (!projected) return;
      points.push(projected);
    }
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.strokeStyle = active ? '#ffd94d' : 'rgba(180,220,255,0.55)';
    ctx.lineWidth = active ? Math.max(3, points[0].scale * 1.6) : 2;
    ctx.shadowColor = active ? '#ffb52e' : 'transparent';
    ctx.shadowBlur = active ? 14 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });
}

function ringCourseFor(goal) {
  const course = (list) => list.map(([x, y, z, heading]) => ({ x, y, z, heading, radius: 34, passed: false }));
  if (goal === 'landing') return course([[0, 150, -760, 0], [0, 110, -430, 0]]);
  if (goal === 'drop') return course([[120, 165, 420, Math.PI / 2], [420, 150, 180, Math.PI / 2]]);
  if (goal === 'tour') return course([[-260, 185, -260, Math.PI / 4], [180, 200, 40, Math.PI / 4], [330, 170, 420, Math.PI / 4], [0, 150, 640, 0]]);
  if (goal === 'patrol') return course([[300, 160, -420, -Math.PI / 2], [40, 180, -300, -Math.PI / 2], [-240, 155, -80, -Math.PI / 2]]);
  return course([[-180, 150, -80, Math.PI / 2], [140, 165, 60, Math.PI / 2], [430, 145, 300, Math.PI / 2]]);
}
