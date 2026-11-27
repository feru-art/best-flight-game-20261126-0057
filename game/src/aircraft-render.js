// The aircraft: a built-looking little prop plane seen from the chase camera.
export function drawAircraft(ctx, view, plane, fuelState, elapsed) {
  const cx = view.width / 2;
  const cy = view.height * 0.66 + plane.pitch * 46;
  const span = Math.min(view.width * 0.42, 520);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.62);
  if (fuelState.smoking) drawSmokeTrail(ctx, span, elapsed);
  drawWing(ctx, span, -1);
  drawWing(ctx, span, 1);
  drawFuselage(ctx, span);
  drawTail(ctx, span);
  drawCanopy(ctx, span);
  drawNavLights(ctx, span, elapsed);
  ctx.restore();
}

export function drawCockpitFrame(ctx, view, plane, fuelState) {
  const w = view.width, h = view.height;
  ctx.fillStyle = '#17202b';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h * 0.78); ctx.quadraticCurveTo(w / 2, h * 0.66, w, h * 0.78); ctx.lineTo(w, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0b1119'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(w * 0.08, h * 0.82); ctx.lineTo(w * 0.2, h * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.92, h * 0.82); ctx.lineTo(w * 0.8, h * 0.3); ctx.stroke();
  drawGauge(ctx, w * 0.36, h * 0.88, 34, plane.speedKts / 240, '#7fe0ff');
  drawGauge(ctx, w * 0.5, h * 0.9, 40, Math.max(0, Math.min(1, plane.y / 320)), '#ffd94d');
  drawGauge(ctx, w * 0.64, h * 0.88, 34, fuelState.fuel / 100, fuelState.lowFuel ? '#ff7a5c' : '#8dff9a');
}

function drawWing(ctx, span, side) {
  const half = span / 2;
  const gradient = ctx.createLinearGradient(0, -10, 0, 26);
  gradient.addColorStop(0, '#e8edf2'); gradient.addColorStop(1, '#9fb2c4');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(side * 14, 2);
  ctx.lineTo(side * half, -12);
  ctx.lineTo(side * half, 4);
  ctx.lineTo(side * 16, 20);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,80,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(side > 0 ? half - 26 : -half, -12, 26, 15);
  ctx.strokeStyle = 'rgba(40,60,80,0.4)';
  ctx.beginPath(); ctx.moveTo(side * half * 0.55, -6); ctx.lineTo(side * half * 0.55, 10); ctx.stroke();
}

function drawFuselage(ctx, span) {
  const body = ctx.createLinearGradient(-24, 0, 24, 0);
  body.addColorStop(0, '#8fa5ba'); body.addColorStop(0.5, '#f2f5f8'); body.addColorStop(1, '#7e95ac');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 6, 25, span * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(35,55,75,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(-25, span * 0.055, 50, 8);
}

function drawTail(ctx, span) {
  ctx.fillStyle = '#c8d4e0';
  ctx.beginPath();
  ctx.moveTo(-6, span * 0.1); ctx.lineTo(0, -span * 0.09); ctx.lineTo(7, span * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(35,55,75,0.55)'; ctx.stroke();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(-3, -span * 0.085, 6, span * 0.05);
  ctx.fillStyle = '#aebfd0';
  ctx.beginPath();
  ctx.moveTo(-span * 0.16, span * 0.11); ctx.lineTo(span * 0.16, span * 0.11); ctx.lineTo(span * 0.1, span * 0.15); ctx.lineTo(-span * 0.1, span * 0.15);
  ctx.closePath(); ctx.fill();
}

function drawCanopy(ctx, span) {
  const glass = ctx.createLinearGradient(0, -span * 0.05, 0, span * 0.05);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#3d7ea6');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -span * 0.005, 13, span * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.7)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawNavLights(ctx, span, elapsed) {
  const blink = Math.sin(elapsed * 5) > 0 ? 1 : 0.35;
  ctx.save();
  ctx.shadowBlur = 16;
  ctx.shadowColor = '#ff4d4d'; ctx.fillStyle = `rgba(255,70,70,${blink})`;
  ctx.beginPath(); ctx.arc(-span / 2 + 4, -4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = '#4dff7a'; ctx.fillStyle = `rgba(80,255,120,${blink})`;
  ctx.beginPath(); ctx.arc(span / 2 - 4, -4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = '#ffffff'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(0, span * 0.14, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSmokeTrail(ctx, span, elapsed) {
  ctx.fillStyle = 'rgba(70,70,75,0.4)';
  for (let i = 0; i < 6; i++) {
    const drift = (elapsed * 30 + i * 22) % 130;
    ctx.beginPath();
    ctx.arc(10 + drift * 0.25, span * 0.12 + drift, 7 + drift * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGauge(ctx, x, y, radius, fraction, colour) {
  ctx.fillStyle = '#0d141d';
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d7186'; ctx.lineWidth = 3; ctx.stroke();
  const angle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(angle) * radius * 0.78, y + Math.sin(angle) * radius * 0.78); ctx.stroke();
  ctx.fillStyle = '#e8f2fa';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
}
