// Flight instruments: big ALT, SPD and HDG readouts a pilot reads at a glance.
import { altitudeFeet, headingDegrees } from './flight-physics.js';

export function drawFlightHud(ctx, view, plane, mission, fuelState, banner) {
  drawCompassStrip(ctx, view, plane);
  drawReadoutPanel(ctx, 18, 52, 'ALT', `${altitudeFeet(plane)} FT`);
  drawReadoutPanel(ctx, 18, 128, 'SPD', `${Math.round(plane.speedKts)} KT`);
  drawReadoutPanel(ctx, 18, 204, 'HDG', `${String(headingDegrees(plane)).padStart(3, '0')}°`);
  drawAttitudeLadder(ctx, view, plane);
  drawFuelDamageGauges(ctx, view, fuelState);
  drawMissionBanner(ctx, view, mission, banner);
  drawWarnings(ctx, view, plane, fuelState);
  drawScoreLine(ctx, view, mission);
}

export function drawReadoutPanel(ctx, x, y, label, value) {
  ctx.fillStyle = 'rgba(8,18,28,0.72)';
  roundRect(ctx, x, y, 168, 64, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8fd4ff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(label, x + 12, y + 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(value, x + 12, y + 27);
}

export function drawAttitudeLadder(ctx, view, plane) {
  const cx = view.width / 2, cy = view.height * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll * 0.55);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  const pitchShift = plane.pitch * 90;
  ctx.beginPath(); ctx.moveTo(-120, pitchShift); ctx.lineTo(-34, pitchShift); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34, pitchShift); ctx.lineTo(120, pitchShift); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  for (const off of [-44, 44]) {
    ctx.beginPath(); ctx.moveTo(-52, pitchShift + off); ctx.lineTo(52, pitchShift + off); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 8, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx + 30, cy);
  ctx.stroke();
}

function drawCompassStrip(ctx, view, plane) {
  const w = Math.min(460, view.width * 0.5);
  const x = view.width / 2 - w / 2, y = 14;
  ctx.fillStyle = 'rgba(8,18,28,0.66)';
  roundRect(ctx, x, y, w, 34, 8); ctx.fill();
  ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const hdg = headingDegrees(plane);
  const labels = [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']];
  for (const [deg, text] of labels) {
    let diff = ((deg - hdg + 540) % 360) - 180;
    if (Math.abs(diff) > 70) continue;
    ctx.fillStyle = diff === 0 ? '#ffd94d' : '#cfe9ff';
    ctx.fillText(text, view.width / 2 + diff * (w / 150), y + 18);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(view.width / 2 - 6, y); ctx.lineTo(view.width / 2 + 6, y); ctx.lineTo(view.width / 2, y + 9); ctx.closePath(); ctx.fill();
}

function drawFuelDamageGauges(ctx, view, fuelState) {
  const x = view.width - 196, y = 52;
  drawBarGauge(ctx, x, y, 'FUEL', fuelState.fuel, fuelState.lowFuel ? '#ff7a5c' : '#8dff9a');
  drawBarGauge(ctx, x, y + 62, 'DMG', fuelState.damage, fuelState.damage > 50 ? '#ff5c5c' : '#ffd94d');
}

function drawBarGauge(ctx, x, y, label, percent, colour) {
  ctx.fillStyle = 'rgba(8,18,28,0.72)';
  roundRect(ctx, x, y, 178, 52, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8fd4ff'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(label, x + 10, y + 6);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`${Math.round(percent)}%`, x + 62, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + 10, y + 30, 158, 12, 6); ctx.fill();
  ctx.fillStyle = colour;
  roundRect(ctx, x + 10, y + 30, Math.max(4, 158 * Math.min(100, percent) / 100), 12, 6); ctx.fill();
}

function drawMissionBanner(ctx, view, mission, banner) {
  const text = banner || (mission.messageTimer > 0 ? mission.message : '');
  if (!text) return;
  ctx.font = '800 25px system-ui, sans-serif';
  const width = Math.min(view.width - 40, ctx.measureText(text).width + 44);
  const x = view.width / 2 - width / 2, y = 58;
  ctx.fillStyle = 'rgba(8,18,28,0.78)';
  roundRect(ctx, x, y, width, 46, 12); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6d8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, view.width / 2, y + 24);
}

function drawWarnings(ctx, view, plane, fuelState) {
  const warnings = [];
  if (plane.stalled) warnings.push(['STALL', '#ff5c5c']);
  if (plane.overspeed) warnings.push(['OVERSPEED', '#ffb52e']);
  if (fuelState.lowFuel && !fuelState.engineOut) warnings.push(['LOW FUEL', '#ff7a5c']);
  if (fuelState.engineOut) warnings.push(['ENGINE OUT — GLIDE HOME', '#ff5c5c']);
  ctx.font = '900 28px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  warnings.forEach(([text, colour], i) => {
    const y = view.height * 0.3 + i * 38;
    ctx.fillStyle = 'rgba(20,8,8,0.66)';
    roundRect(ctx, view.width / 2 - 170, y - 20, 340, 40, 10); ctx.fill();
    ctx.fillStyle = colour;
    ctx.fillText(text, view.width / 2, y + 1);
  });
}

function drawScoreLine(ctx, view, mission) {
  ctx.fillStyle = 'rgba(8,18,28,0.66)';
  roundRect(ctx, view.width / 2 - 190, view.height - 46, 380, 34, 9); ctx.fill();
  ctx.fillStyle = '#eaf6ff'; ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const timer = mission.timeLeft > 0 ? `  ·  ${Math.ceil(mission.timeLeft)}s` : '';
  ctx.fillText(`${mission.sortieName}  ·  Rings ${mission.ringsFlown}/${mission.rings.length}  ·  Score ${mission.score}${timer}`, view.width / 2, view.height - 28);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
