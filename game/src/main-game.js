// Skyward Sorties: the game loop that wires physics, camera, missions and HUD together.
import { createAircraftState, updateAircraftPhysics } from './flight-physics.js';
import { createChaseCamera, updateChaseCamera, projectPoint } from './camera-chase.js';
import { createPilotInput, readPilotInput, consumePilotButtons } from './input-controls.js';
import { drawTerrainAndRunway, terrainHeightAt, RUNWAY } from './terrain-world.js';
import { SORTIES, createMission, updateMission, drawTargetRings } from './missions.js';
import { createFuelDamageState, burnFuel, applyDamage, refuelAndRepair, damagePowerLoss } from './fuel-damage.js';
import { gradeTouchdown, landingBannerText } from './landing-grade.js';
import { drawAircraft, drawCockpitFrame } from './aircraft-render.js';
import { drawFlightHud } from './hud-instruments.js';
import { createEngineAudio, startEngineAudio, updateEngineAudio } from './audio-engine.js';

const canvas = document.getElementById('flight-canvas');
const ctx = canvas.getContext('2d');
const altitudeReadout = document.getElementById('hud-altitude');
const params = new URLSearchParams(location.search);
const shotScene = params.get('shot') || '';

const view = { width: 1280, height: 720 };
const input = createPilotInput(canvas);
const audio = createEngineAudio();
const camera = createChaseCamera();

let sortieIndex = clampSortieIndex(Number(params.get('sortie') || 0));
let sortie = SORTIES[sortieIndex];
let plane = null;
let mission = null;
let fuelState = null;
let banner = '';
let bannerTimer = 0;
let elapsed = 0;
let lastTimestamp = 0;
let frozenSteps = 0;

function clampSortieIndex(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(SORTIES.length - 1, Math.floor(value)));
}

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  view.width = Math.round(window.innerWidth * ratio);
  view.height = Math.round(window.innerHeight * ratio);
  canvas.width = view.width;
  canvas.height = view.height;
}

function snapCameraBehindPlane() {
  const back = camera.mode === 'cockpit' ? 1.5 : 15;
  const up = camera.mode === 'cockpit' ? 1.6 : 4.6;
  camera.x = plane.x - Math.sin(plane.heading) * back;
  camera.z = plane.z - Math.cos(plane.heading) * back;
  camera.y = plane.y + up;
  camera.yaw = plane.heading;
  camera.pitch = plane.pitch * 0.72 - 0.05;
  camera.roll = plane.roll * 0.38;
}

function startSortie(index) {
  sortieIndex = clampSortieIndex(index);
  sortie = SORTIES[sortieIndex];
  plane = createAircraftState(sortie.start);
  mission = createMission(sortie);
  fuelState = createFuelDamageState();
  banner = '';
  bannerTimer = 0;
  elapsed = 0;
  snapCameraBehindPlane();
}

function applyShotScene() {
  if (!shotScene) return;
  if (shotScene === 'landing') {
    startSortie(1);
    plane.x = 0; plane.y = RUNWAY.height + 2.2; plane.z = -190;
    plane.heading = 0; plane.pitch = -0.02; plane.roll = 0.03;
    plane.speedKts = 84; plane.throttle = 0.22;
    mission.ringsFlown = 2; mission.nextRing = 2; mission.score = 500;
  } else if (shotScene === 'mission') {
    startSortie(2);
    plane.x = 40; plane.y = 165; plane.z = 420;
    plane.heading = Math.PI / 2; plane.pitch = 0.02; plane.roll = -0.12;
    plane.speedKts = 132; plane.throttle = 0.64;
    mission.ringsFlown = 1; mission.nextRing = 1; mission.score = 250;
    mission.timeLeft = 58;
    banner = 'Ring 1 clear  +250';
    bannerTimer = 999;
  } else if (shotScene === 'lowfuel') {
    startSortie(4);
    plane.x = 180; plane.y = 168; plane.z = -390;
    plane.heading = -Math.PI / 2; plane.pitch = -0.03; plane.roll = 0.18;
    plane.speedKts = 121; plane.throttle = 0.58;
    fuelState.fuel = 14; fuelState.lowFuel = true;
    fuelState.damage = 38; fuelState.smoking = true;
    mission.ringsFlown = 1; mission.nextRing = 1; mission.score = 250;
  } else {
    startSortie(0);
    plane.x = -420; plane.y = 152; plane.z = -84;
    plane.heading = Math.PI / 2; plane.pitch = 0.03; plane.roll = -0.08;
    plane.speedKts = 126; plane.throttle = 0.62;
  }
  snapCameraBehindPlane();
}

function handleGroundContact() {
  const groundY = Math.max(terrainHeightAt(plane.x, plane.z, sortie.terrain), 0);
  if (plane.y > groundY + 1.2) {
    if (plane.onGround && plane.speedKts > 72 && plane.pitch > 0.08) {
      plane.onGround = false;
      plane.landed = false;
    }
    return;
  }
  plane.y = groundY + 1.2;
  if (plane.onGround) {
    plane.verticalSpeedMs = 0;
    return;
  }
  const verdict = gradeTouchdown(plane);
  applyDamage(fuelState, verdict.damage);
  if (verdict.landed) {
    plane.onGround = true;
    plane.landed = true;
    mission.score += verdict.score;
    refuelAndRepair(fuelState);
    if (mission.goal === 'landing' || mission.nextRing >= mission.rings.length) mission.complete = true;
  } else {
    plane.crashed = true;
    plane.onGround = true;
  }
  banner = landingBannerText(verdict);
  bannerTimer = 8;
}

function stepSimulation(dt) {
  elapsed += dt;
  readPilotInput(input);
  const buttons = consumePilotButtons(input);
  if (buttons.restart) startSortie(sortieIndex);
  if (buttons.sortie >= 1 && buttons.sortie <= SORTIES.length) startSortie(buttons.sortie - 1);
  if (buttons.camera) {
    camera.mode = camera.mode === 'chase' ? 'cockpit' : 'chase';
    snapCameraBehindPlane();
  }
  if (bannerTimer > 0) bannerTimer -= dt;
  if (bannerTimer <= 0) banner = '';

  plane.throttle = Math.min(plane.throttle, damagePowerLoss(fuelState));
  updateAircraftPhysics(plane, input, sortie.handling, dt);
  burnFuel(fuelState, plane, dt);
  if (plane.overspeed) applyDamage(fuelState, dt * 2.2);
  updateMission(mission, plane, dt);
  handleGroundContact();
  updateChaseCamera(camera, plane, dt);
  updateEngineAudio(audio, plane);
  altitudeReadout.textContent = `Altitude ${Math.round(plane.y * 3.28084)} feet, speed ${Math.round(plane.speedKts)} knots`;
}

function drawSky() {
  const gradient = ctx.createLinearGradient(0, 0, 0, view.height);
  gradient.addColorStop(0, sortie.palette.skyTop);
  gradient.addColorStop(0.55, sortie.palette.skyHorizon);
  gradient.addColorStop(1, sortie.palette.skyHorizon);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, view.width, view.height);
  const sunX = view.width * 0.78 - Math.sin(camera.yaw) * 60;
  const sunY = view.height * 0.16;
  ctx.save();
  ctx.shadowColor = sortie.palette.sun;
  ctx.shadowBlur = 46;
  ctx.fillStyle = sortie.palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFrame() {
  drawSky();
  drawTerrainAndRunway(ctx, view, camera, plane, sortie, projectPoint);
  drawTargetRings(ctx, view, camera, mission, projectPoint, elapsed);
  if (camera.mode === 'cockpit') drawCockpitFrame(ctx, view, plane, fuelState);
  else drawAircraft(ctx, view, plane, fuelState, elapsed);
  drawFlightHud(ctx, view, plane, mission, fuelState, banner);
}

function frameLoop(timestamp) {
  const rawDt = lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 1 / 60;
  lastTimestamp = timestamp;
  if (shotScene) {
    if (frozenSteps < 90) {
      stepSimulation(1 / 60);
      frozenSteps += 1;
    }
  } else {
    stepSimulation(Math.min(rawDt, 0.05));
  }
  drawFrame();
  requestAnimationFrame(frameLoop);
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('pointerdown', () => startEngineAudio(audio), { once: true });
window.addEventListener('keydown', () => startEngineAudio(audio), { once: true });

resizeCanvas();
startSortie(sortieIndex);
applyShotScene();
requestAnimationFrame(frameLoop);
