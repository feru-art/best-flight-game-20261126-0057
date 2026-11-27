// The island: heightfield terrain, coast, fields and the home runway.
export const RUNWAY = { x: 0, zMin: -420, zMax: 420, halfWidth: 17, height: 14 };
export const WATER_LEVEL = 0;

export function terrainHeightAt(x, z, terrain) {
  const dist = Math.hypot(x, z);
  const island = 74 * Math.exp(-((dist / 1050) ** 2));
  const hills = terrain.amplitude * (
    Math.sin(x * 0.0038 + terrain.seed) * Math.cos(z * 0.0031 - terrain.seed * 0.7) * 0.6 +
    Math.sin((x + z) * 0.0016 + terrain.seed * 2.1) * 0.4
  );
  const ridge = terrain.ridge * Math.max(0, Math.sin(x * 0.0012 + 1.3)) * Math.exp(-(((z - 650) / 480) ** 2));
  let height = island + hills + ridge - 6;
  const runwayBlend = runwayBlendAt(x, z);
  height = height * (1 - runwayBlend) + RUNWAY.height * runwayBlend;
  return height;
}

export function isOnRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.halfWidth + 3 && z >= RUNWAY.zMin && z <= RUNWAY.zMax;
}

export function drawTerrainAndRunway(ctx, view, camera, plane, sortie, project) {
  const cell = 52, range = 7;
  const baseX = Math.round(plane.x / cell) * cell;
  const baseZ = Math.round(plane.z / cell) * cell;
  const quads = [];
  for (let i = -range; i < range; i++) {
    for (let j = -range; j < range; j++) {
      const x0 = baseX + i * cell, z0 = baseZ + j * cell;
      const corners = [
        groundPoint(x0, z0, sortie), groundPoint(x0 + cell, z0, sortie),
        groundPoint(x0 + cell, z0 + cell, sortie), groundPoint(x0, z0 + cell, sortie),
      ];
      const projected = corners.map((p) => project(camera, view, p));
      if (projected.some((p) => p === null)) continue;
      const depth = projected.reduce((sum, p) => sum + p.depth, 0) / 4;
      const height = corners.reduce((sum, p) => sum + p.y, 0) / 4;
      quads.push({ projected, depth, height, cellX: i + Math.round(baseX / cell), cellZ: j + Math.round(baseZ / cell) });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const quad of quads) {
    ctx.fillStyle = terrainColour(quad.height, quad.cellX, quad.cellZ, sortie.palette);
    tracePolygon(ctx, quad.projected);
    ctx.fill();
  }
  drawRunwayStrip(ctx, view, camera, project);
}

export function drawRunwayStrip(ctx, view, camera, project) {
  const y = RUNWAY.height + 0.4;
  const segments = 10;
  const segLength = (RUNWAY.zMax - RUNWAY.zMin) / segments;
  ctx.fillStyle = '#3c4148';
  for (let s = 0; s < segments; s++) {
    const z0 = RUNWAY.zMin + s * segLength;
    const z1 = z0 + segLength;
    const corners = [
      { x: -RUNWAY.halfWidth, y, z: z0 }, { x: RUNWAY.halfWidth, y, z: z0 },
      { x: RUNWAY.halfWidth, y, z: z1 }, { x: -RUNWAY.halfWidth, y, z: z1 },
    ].map((p) => project(camera, view, p));
    if (corners.some((p) => p === null)) continue;
    tracePolygon(ctx, corners); ctx.fill();
  }
  ctx.strokeStyle = '#f4f6f2'; ctx.lineWidth = 3;
  for (let z = RUNWAY.zMin + 24; z < RUNWAY.zMax - 20; z += 44) {
    const a = project(camera, view, { x: 0, y: y + 0.2, z });
    const b = project(camera, view, { x: 0, y: y + 0.2, z: z + 20 });
    if (!a || !b) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  drawThresholdBars(ctx, view, camera, project, y);
}

function drawThresholdBars(ctx, view, camera, project, y) {
  ctx.fillStyle = '#f8faf5';
  for (const zEdge of [RUNWAY.zMin + 6, RUNWAY.zMax - 14]) {
    for (let x = -13; x <= 13; x += 6.5) {
      const a = project(camera, view, { x, y: y + 0.2, z: zEdge });
      const b = project(camera, view, { x: x + 3.4, y: y + 0.2, z: zEdge + 8 });
      if (!a || !b) continue;
      ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(2, Math.abs(b.x - a.x)), Math.max(2, Math.abs(b.y - a.y)));
    }
  }
}

function groundPoint(x, z, sortie) {
  const height = terrainHeightAt(x, z, sortie.terrain);
  return { x, y: Math.max(height, WATER_LEVEL), z };
}

function terrainColour(height, cellX, cellZ, palette) {
  if (height <= WATER_LEVEL + 0.4) return palette.water;
  if (height < 4) return palette.sand;
  if (height > 88) return palette.snow;
  if (height > 58) return palette.rock;
  const field = hashCell(cellX, cellZ) % 4;
  if (height < 26 && field === 0) return palette.fieldA;
  if (height < 26 && field === 1) return palette.fieldB;
  return height < 34 ? palette.grassLow : palette.grassHigh;
}

function hashCell(x, z) {
  let n = (x * 374761393 + z * 668265263) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return Math.abs(n ^ (n >> 16));
}

function runwayBlendAt(x, z) {
  const dx = Math.max(0, Math.abs(x - RUNWAY.x) - 46) / 90;
  const dz = Math.max(0, Math.abs(z) - 430) / 120;
  const d = Math.hypot(dx, dz);
  return Math.max(0, 1 - d);
}

function tracePolygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}
