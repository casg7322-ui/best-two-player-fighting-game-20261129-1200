// Cinder Clash — canvas renderer. All vector drawing, no assets, no network.
// Draws the stage, both fighters in per-state poses, HUD, banners and particles.

import { ARENA } from './fighters.js';

const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
const BODY_FONT = 'bold 15px "Helvetica Neue", Arial, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawStage(ctx, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, '#241631');
  sky.addColorStop(0.55, '#5c2318');
  sky.addColorStop(1, '#c65a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);

  // Low sun with a warm halo.
  const glow = ctx.createRadialGradient(985, 430, 10, 985, 430, 190);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 130, 50, 0.35)');
  glow.addColorStop(1, 'rgba(255, 130, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(780, 220, 410, 420);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(985, 430, 46, 0, Math.PI * 2);
  ctx.fill();

  // Mountain ridges.
  ctx.fillStyle = '#3a2140';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 380); ctx.lineTo(330, 500); ctx.lineTo(520, 400);
  ctx.lineTo(700, 520); ctx.lineTo(900, 420); ctx.lineTo(1080, 520);
  ctx.lineTo(1280, 430); ctx.lineTo(1280, 600); ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1830';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(240, 460); ctx.lineTo(470, 560); ctx.lineTo(760, 470);
  ctx.lineTo(1020, 560); ctx.lineTo(1280, 490); ctx.lineTo(1280, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();

  // Twin forges: stone shells with glowing mouths.
  drawForge(ctx, 150, time);
  drawForge(ctx, 1130, time);

  // Torch posts with flickering flames.
  drawTorch(ctx, 305, time, 0);
  drawTorch(ctx, 975, time, 1.7);

  // Stone floor with perspective seams and a gold edge.
  const floor = ctx.createLinearGradient(0, ARENA.floorY, 0, ARENA.height);
  floor.addColorStop(0, '#4a3a34');
  floor.addColorStop(1, '#241a16');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 90, ARENA.floorY);
    ctx.lineTo(640 + i * 190, ARENA.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 648); ctx.lineTo(ARENA.width, 648);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, ARENA.floorY - 3, ARENA.width, 4);

  // Ambient embers drifting up from the forges — deterministic in `time`,
  // so a frozen screenshot shows them mid-air instead of stacked at one point.
  for (let i = 0; i < 14; i++) {
    const baseX = i % 2 === 0 ? 150 : 1130;
    const drift = ((i * 53 + time * 0.9) % 260);
    const ex = baseX + ((i * 37) % 70) - 35 + Math.sin(time * 0.05 + i) * 8;
    const ey = 560 - drift;
    ctx.globalAlpha = 0.25 + 0.55 * (drift / 260);
    ctx.fillStyle = i % 3 === 0 ? '#ffd76a' : '#ff8a3c';
    ctx.beginPath();
    ctx.arc(ex, ey, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawForge(ctx, x, time) {
  const flick = 0.75 + Math.sin(time * 0.11 + x) * 0.12 + Math.sin(time * 0.23 + x * 2) * 0.08;
  ctx.fillStyle = '#33272a';
  ctx.beginPath();
  ctx.moveTo(x - 62, ARENA.floorY);
  ctx.lineTo(x - 48, 470); ctx.lineTo(x + 48, 470); ctx.lineTo(x + 62, ARENA.floorY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a1c';
  ctx.fillRect(x - 20, 420, 40, 52);
  const mouth = ctx.createRadialGradient(x, 540, 4, x, 540, 52);
  mouth.addColorStop(0, `rgba(255, 200, 90, ${0.95 * flick})`);
  mouth.addColorStop(0.6, `rgba(255, 110, 30, ${0.7 * flick})`);
  mouth.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = mouth;
  ctx.beginPath();
  ctx.arc(x, 540, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 170, 60, ${0.9 * flick})`;
  ctx.beginPath();
  ctx.moveTo(x - 26, 572);
  ctx.quadraticCurveTo(x, 512, x + 26, 572);
  ctx.closePath();
  ctx.fill();
}

function drawTorch(ctx, x, time, phase) {
  ctx.fillStyle = '#2c2019';
  ctx.fillRect(x - 4, 500, 8, 100);
  const fl = 1 + Math.sin(time * 0.31 + phase) * 0.18;
  const g = ctx.createRadialGradient(x, 492, 2, x, 492, 30);
  g.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
  g.addColorStop(0.5, 'rgba(255, 140, 40, 0.5)');
  g.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, 492, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.moveTo(x, 478 - 8 * fl);
  ctx.quadraticCurveTo(x + 9, 492, x, 502);
  ctx.quadraticCurveTo(x - 9, 492, x, 478 - 8 * fl);
  ctx.fill();
}

// One fighter, drawn facing right in local space (origin at feet center).
function drawFighter(ctx, f, time) {
  const d = f.def;
  const H = d.height;
  const W = d.width;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, W * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'down' || f.state === 'ko') {
    drawLying(ctx, f, H, W);
    ctx.restore();
    return;
  }

  const bob = f.state === 'idle' ? Math.sin(time * 0.09 + f.defIndex * 2) * 3 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' && f.attack === 'rush' ? 0.3
    : f.state === 'attack' && f.attack === 'kick' ? -0.1 : f.state === 'block' ? 0.08 : 0;
  ctx.rotate(lean);
  ctx.translate(0, bob);

  const hipY = -H * 0.52;
  const shoulderY = -H * 0.8;
  const headY = -H * 0.9;
  const headR = H * 0.085;
  const swing = f.state === 'walk' ? Math.sin(time * 0.35) * 14 : 0;
  const tuck = f.state === 'jump';

  // Legs.
  if (f.state === 'attack' && f.attack === 'kick') {
    limb(ctx, 0, hipY, -W * 0.28, -H * 0.08, 13, d.dark);
    limb(ctx, 0, hipY, W * 0.95, -H * 0.34, 14, d.color);
    limb(ctx, W * 0.95, -H * 0.34, W * 1.12, -H * 0.34, 12, d.trim);
  } else if (f.state === 'attack' && f.attack === 'sweep') {
    limb(ctx, 0, hipY - H * 0.12, -W * 0.3, -H * 0.05, 13, d.dark);
    limb(ctx, 0, hipY - H * 0.12, W * 1.05, -H * 0.06, 13, d.color);
  } else if (tuck) {
    limb(ctx, 0, hipY, -W * 0.2, -H * 0.22, 13, d.dark);
    limb(ctx, 0, hipY, W * 0.3, -H * 0.2, 13, d.color);
  } else {
    limb(ctx, 0, hipY, -W * 0.22 + swing * 0.4, 0, 13, d.dark);
    limb(ctx, 0, hipY, W * 0.24 - swing * 0.4, 0, 13, d.color);
  }

  // Torso.
  ctx.fillStyle = d.color;
  rr(ctx, -W * 0.34, shoulderY, W * 0.68, H * 0.32, 10);
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-W * 0.34, shoulderY + H * 0.26, W * 0.68, 4);

  // Arms by pose.
  const armY = shoulderY + H * 0.05;
  if (f.state === 'attack' && (f.attack === 'jab' || f.attack === 'bolt')) {
    limb(ctx, 0, armY, W * 0.9, armY - 2, 11, d.color);
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(W * 0.94, armY - 2, 8, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, 0, armY, -W * 0.3, armY + H * 0.1, 10, d.dark);
    if (f.attack === 'bolt' && f.attackT >= f.def.moves.bolt.startup - 2) {
      const g = ctx.createRadialGradient(W * 1.05, armY - 2, 2, W * 1.05, armY - 2, 26);
      g.addColorStop(0, 'rgba(255,220,120,0.95)');
      g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(W * 1.05, armY - 2, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'attack' && f.attack === 'rush') {
    limb(ctx, 0, armY, -W * 0.55, armY + H * 0.06, 11, d.dark);
    limb(ctx, 0, armY, -W * 0.5, armY - H * 0.08, 11, d.color);
  } else if (f.state === 'block') {
    limb(ctx, 0, armY, W * 0.42, armY + H * 0.02, 11, d.color);
    limb(ctx, 0, armY + H * 0.06, W * 0.38, armY + H * 0.1, 11, d.dark);
  } else if (f.state === 'win') {
    const wave = Math.sin(time * 0.15) * 6;
    limb(ctx, 0, armY, W * 0.3, armY - H * 0.3 + wave, 11, d.color);
    limb(ctx, 0, armY, -W * 0.3, armY + H * 0.12, 10, d.dark);
  } else if (f.state === 'hit') {
    limb(ctx, 0, armY, W * 0.2, armY - H * 0.22, 10, d.color);
    limb(ctx, 0, armY, -W * 0.35, armY - H * 0.14, 10, d.dark);
  } else {
    limb(ctx, 0, armY, W * 0.3, armY + H * 0.14, 11, d.color);
    limb(ctx, 0, armY, -W * 0.28, armY + H * 0.12, 10, d.dark);
  }

  // Head + fighter-specific dress.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  if (f.defIndex === 0) {
    // Kira: crimson headband, two tails streaming back, gold scarf.
    ctx.fillStyle = d.trim;
    ctx.fillRect(-headR, headY - headR * 0.45, headR * 2, 6);
    const flutter = Math.sin(time * 0.22) * 5;
    limb(ctx, -headR * 0.8, headY - headR * 0.3, -headR * 2.4, headY - headR * 0.9 + flutter, 5, d.color);
    limb(ctx, -headR * 0.8, headY - headR * 0.1, -headR * 2.1, headY + headR * 0.5 + flutter, 5, d.trim);
    limb(ctx, 0, shoulderY + 4, -W * 0.5, shoulderY + H * 0.12 + flutter * 0.5, 6, d.trim);
  } else {
    // Doru: stone pauldrons, thin circlet, heavy beard.
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(-W * 0.3, shoulderY + 4, 11, 0, Math.PI * 2);
    ctx.arc(W * 0.3, shoulderY + 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-headR, headY - headR * 0.75, headR * 2, 4);
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.moveTo(-headR * 0.7, headY + headR * 0.3);
    ctx.lineTo(headR * 0.7, headY + headR * 0.3);
    ctx.lineTo(0, headY + headR * 1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawLying(ctx, f, H, W) {
  const d = f.def;
  const lyingY = -H * 0.16;
  ctx.fillStyle = d.color;
  rr(ctx, -W * 0.85, lyingY - H * 0.14, W * 1.7, H * 0.28, 12);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(-W * 0.95, lyingY - H * 0.05, H * 0.085, 0, Math.PI * 2);
  ctx.fill();
  limb(ctx, W * 0.7, lyingY, W * 1.05, lyingY - H * 0.08, 11, d.dark);
  limb(ctx, W * 0.7, lyingY + H * 0.06, W * 1.0, lyingY + H * 0.14, 11, d.color);
  if (f.state === 'ko') {
    // Dizzy stars circling the head.
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(-W * 0.95 + Math.cos(a) * 26, lyingY - H * 0.3 + Math.sin(a) * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawProjectile(ctx, p) {
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, p.trim);
  g.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, p.size * a), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function healthColor(hp) {
  if (hp > 50) return '#58d68d';
  if (hp > 25) return '#f5b942';
  return '#e8442e';
}

function drawHealthBar(ctx, x, y, w, h, hp, flip) {
  ctx.fillStyle = '#160f0d';
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const frac = Math.max(0, hp / 100);
  const fillW = (w - 6) * frac;
  const fx = flip ? x + w - 3 - fillW : x + 3;
  // Segmented fill: 10 blocks with small gaps.
  ctx.fillStyle = healthColor(hp);
  const seg = (w - 6) / 10;
  for (let i = 0; i < 10; i++) {
    const segStart = x + 3 + i * seg;
    const segEnd = segStart + seg - 2;
    const coverL = Math.min(Math.max(fx, segStart), segEnd);
    const coverR = Math.min(Math.max(fx + fillW, segStart), segEnd);
    if (coverR > coverL) ctx.fillRect(coverL, y + 3, coverR - coverL, h - 6);
  }
  ctx.strokeStyle = 'rgba(255,215,106,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 5);
  ctx.stroke();
}

function drawPips(ctx, cx, y, wins, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, meter, alignRight, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, x, y, w, 12, 6);
  ctx.fill();
  const frac = Math.max(0, meter / 100);
  ctx.fillStyle = meter >= 50 ? '#ffd76a' : '#7fb3c8';
  const fillW = (w - 4) * frac;
  ctx.fillRect(alignRight ? x + w - 2 - fillW : x + 2, y + 2, fillW, 8);
  ctx.strokeStyle = 'rgba(255,215,106,0.5)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 12, 6);
  ctx.stroke();
  ctx.font = BODY_FONT;
  ctx.fillStyle = meter >= 50 ? '#ffd76a' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(meter >= 50 ? 'RUSH READY — ' + label : label, alignRight ? x + w : x, y - 6);
}

function drawHUD(ctx, match, time) {
  const [a, b] = match.fighters;
  drawHealthBar(ctx, 60, 30, 500, 26, a.hp, false);
  drawHealthBar(ctx, 720, 30, 500, 26, b.hp, true);
  ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('KIRA', 60, 78);
  ctx.fillStyle = '#ffb03a';
  ctx.font = BODY_FONT;
  ctx.fillText('THE EMBER SWIFT', 128, 78);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('DORU', 1220, 78);
  ctx.fillStyle = '#d8cdb4';
  ctx.font = BODY_FONT;
  ctx.fillText('THE STONE BULWARK', 1152, 78);
  // Timer disc.
  ctx.fillStyle = '#160f0d';
  ctx.beginPath();
  ctx.arc(640, 46, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(match.timerSeconds), 640, 57);
  ctx.font = 'bold 13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`ROUND ${match.round} · FIRST TO 2`, 640, 96);
  drawPips(ctx, 566, 46, match.wins[0], '#ffb03a');
  drawPips(ctx, 688, 46, match.wins[1], '#7fb3c8');
  drawMeter(ctx, 60, 668, 260, a.meter, false, 'P1 METER');
  drawMeter(ctx, 960, 668, 260, b.meter, true, 'P2 METER');
  // Controls footer.
  ctx.font = '13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'center';
  ctx.fillText('P1  A/D MOVE · W JUMP · S BLOCK · F/G/H STRIKES · R BOLT · T RUSH      P2  ←/→ MOVE · ↑ JUMP · ↓ BLOCK · K/L/; STRIKES · O BOLT · P RUSH', 640, 706);
}

function drawBanner(ctx, match) {
  const b = match.banner;
  if (!b || b.left <= 0 || !b.text) return;
  const big = b.text === 'K.O.' ? 118 : b.text === 'FIGHT!' ? 96 : 84;
  ctx.textAlign = 'center';
  ctx.font = `${big}px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,4,0.85)';
  ctx.strokeText(b.text, 640, 320);
  ctx.fillStyle = b.text === 'K.O.' ? '#ff5a3c' : b.text === 'FIGHT!' ? '#ffd76a' : '#ffffff';
  ctx.fillText(b.text, 640, 320);
  if (b.sub) {
    ctx.font = 'bold 26px "Helvetica Neue", Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(20,8,4,0.85)';
    ctx.strokeText(b.sub, 640, 368);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(b.sub, 640, 368);
  }
}

function drawTitleCard(ctx, x, y, w, h, selected) {
  ctx.fillStyle = selected ? 'rgba(255,183,58,0.16)' : 'rgba(10,6,8,0.55)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = selected ? 3 : 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawTitle(match, selection, time) {
    drawStage(ctx, time);
    // Title-screen fighters flank the menu instead of standing on it: the
    // menu band runs x 340-940, so they pose at the open edges of the stage.
    const [a, b] = match.fighters;
    drawFighter(ctx, { ...a, x: 250, facing: 1, state: 'idle' }, time);
    drawFighter(ctx, { ...b, x: 1010, facing: -1, state: 'idle' }, time);

    ctx.textAlign = 'center';
    ctx.font = `92px ${FONT}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20,8,4,0.9)';
    ctx.strokeText('CINDER CLASH', 640, 128);
    const grad = ctx.createLinearGradient(0, 60, 0, 130);
    grad.addColorStop(0, '#ffe9a8');
    grad.addColorStop(1, '#ff7a2e');
    ctx.fillStyle = grad;
    ctx.fillText('CINDER CLASH', 640, 128);
    ctx.font = 'bold 26px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('A S H E S   O F   T H E   T W I N   F O R G E', 640, 168);

    // Fighter cards.
    const defs = match.fighters.map((f) => f.def);
    const cards = [
      { x: 90, def: defs[0], speed: 0.95, reach: 0.55, power: 0.6 },
      { x: 720, def: defs[1], speed: 0.45, reach: 0.8, power: 0.9 },
    ];
    for (const c of cards) {
      drawTitleCard(ctx, c.x, 210, 470, 210, false);
      ctx.textAlign = 'left';
      ctx.fillStyle = c.def.color;
      ctx.font = `34px ${FONT}`;
      ctx.fillText(c.def.name, c.x + 24, 258);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(c.def.title.toUpperCase(), c.x + 24, 284);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '15px "Helvetica Neue", Arial, sans-serif';
      const words = c.def.blurb.split(' ');
      let line = '';
      let ly = 312;
      for (const word of words) {
        if ((line + ' ' + word).trim().length > 42) {
          ctx.fillText(line.trim(), c.x + 24, ly);
          line = word;
          ly += 20;
        } else line += ' ' + word;
      }
      ctx.fillText(line.trim(), c.x + 24, ly);
      const bars = [['SPEED', c.speed], ['REACH', c.reach], ['POWER', c.power]];
      let by = 356;
      for (const [label, frac] of bars) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 12px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText(label, c.x + 24, by + 4);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(c.x + 100, by - 6, 320, 10);
        ctx.fillStyle = c.def.trim;
        ctx.fillRect(c.x + 100, by - 6, 320 * frac, 10);
        by += 20;
      }
    }

    // Mode menu.
    const modes = [
      { key: '1', label: '1P VS CPU — KIRA VS DORU, YOU PLAY KIRA' },
      { key: '2', label: '2P LOCAL — TWO FIGHTERS, ONE KEYBOARD' },
      { key: '0', label: 'CPU DEMO — WATCH THE FORGE FIGHT ITSELF' },
    ];
    let my = 470;
    modes.forEach((m, i) => {
      const sel = selection === i;
      ctx.textAlign = 'center';
      ctx.font = sel ? 'bold 24px "Helvetica Neue", Arial, sans-serif' : '20px "Helvetica Neue", Arial, sans-serif';
      if (sel) {
        ctx.fillStyle = 'rgba(255,183,58,0.25)';
        rr(ctx, 340, my - 26, 600, 36, 8);
        ctx.fill();
      }
      ctx.fillStyle = sel ? '#ffd76a' : 'rgba(255,255,255,0.85)';
      ctx.fillText(`${m.key} — ${m.label}`, 640, my);
      my += 44;
    });
    ctx.font = '15px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('CLICK A MODE OR PRESS 1 / 2 / 0  ·  P PAUSES A FIGHT  ·  R REMATCH AT THE END', 640, 640);
    ctx.fillText('A COMPLETE TWO-PLAYER FIGHTING GAME · KEYBOARD + MOUSE · OFFLINE · NO DOWNLOADS', 640, 668);
  }

  function drawMatchEnd(match) {
    ctx.fillStyle = 'rgba(12,5,4,0.72)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    const winner = match.fighters[match.matchWinner];
    const loser = match.fighters[1 - match.matchWinner];
    ctx.textAlign = 'center';
    ctx.font = `96px ${FONT}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20,8,4,0.9)';
    ctx.strokeText(`${winner.def.name} WINS!`, 640, 300);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`${winner.def.name} WINS!`, 640, 300);
    ctx.font = 'bold 30px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`takes the forge ${match.wins[match.matchWinner]} — ${match.wins[1 - match.matchWinner]} over ${loser.def.name}`, 640, 352);
    ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('R — REMATCH      T — TITLE', 640, 420);
    ctx.font = '15px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('Best of three · first to two rounds · 60-second rounds', 640, 460);
  }

  function draw(match, ui) {
    const time = ui.time || 0;
    ctx.clearRect(0, 0, ARENA.width, ARENA.height);
    if (ui.mode === 'title') {
      drawTitle(match, ui.selection ?? 0, time);
      return;
    }
    drawStage(ctx, time);
    for (const p of match.projectiles) drawProjectile(ctx, p);
    for (const f of match.fighters) drawFighter(ctx, f, time);
    drawParticles(ctx, match.particles);
    drawHUD(ctx, match, time);
    drawBanner(ctx, match);
    if (match.phase === 'matchEnd') drawMatchEnd(match);
    if (ui.paused && match.phase === 'fight') {
      ctx.fillStyle = 'rgba(12,5,4,0.6)';
      ctx.fillRect(0, 0, ARENA.width, ARENA.height);
      ctx.textAlign = 'center';
      ctx.font = `72px ${FONT}`;
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('PAUSED', 640, 360);
      ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('P — RESUME', 640, 404);
    }
  }

  return { draw };
}
