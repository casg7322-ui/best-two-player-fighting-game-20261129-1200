// Cinder Clash — shell: fixed 60 Hz loop, title/fight modes, pause, rematch,
// click-to-start, and the deterministic ?shot= staging used for screenshots.

import { ARENA, mulberry32 } from './fighters.js';
import { createMatch, stepMatch } from './engine.js';
import { makeBrain, decideBrain } from './brain.js';
import { createRenderer } from './render.js';
import { playEvent, unlockAudio } from './sound.js';
import { createInput } from './input.js';

window.onerror = (msg) => { document.title = 'ERR: ' + msg; };

const canvas = document.getElementById('arena');
const renderer = createRenderer(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let mode = 'title'; // title | fight
let selection = 0; // 0 = 1P vs CPU, 1 = 2P local, 2 = CPU demo
let paused = false;
let match = createMatch({ seed });
let brains = [null, null];
let time = 0;
let last = performance.now();
let acc = 0;

function startFight(kind) {
  match = createMatch({ seed });
  const rng0 = mulberry32(seed * 31 + 11);
  const rng1 = mulberry32(seed * 17 + 5);
  // 1P vs CPU: only Doru is a brain. 2P local: no brains. Demo: both brains.
  brains = [
    kind === 'demo' ? makeBrain('normal', rng0) : null,
    kind === '2p' ? null : makeBrain('normal', rng1),
  ];
  lastKind = kind;
  mode = 'fight';
  paused = false;
  unlockAudio();
}

function drainEvents() {
  for (const e of match.events) playEvent(e.sound);
  match.events.length = 0;
}

function stepFrame() {
  if (mode !== 'fight' || paused) return;
  const inputs = [
    brains[0] ? decideBrain(brains[0], match, 0) : input.read(0),
    brains[1] ? decideBrain(brains[1], match, 1) : input.read(1),
  ];
  stepMatch(match, inputs);
  drainEvents();
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;
  let guard = 0;
  while (acc >= 1000 / 60 && guard < 5) {
    time++;
    stepFrame();
    acc -= 1000 / 60;
    guard++;
  }
  renderer.draw(match, { mode, selection, paused, time });
}

function onMenuKey(code) {
  unlockAudio();
  if (mode === 'title') {
    if (code === 'Digit1' || code === 'Enter' || code === 'Space') { selection = 0; startFight('cpu'); }
    else if (code === 'Digit2') { selection = 1; startFight('2p'); }
    else if (code === 'Digit0') { selection = 2; startFight('demo'); }
    return;
  }
  if (mode === 'fight') {
    if (code === 'KeyP' && match.phase === 'fight') paused = !paused;
    else if (code === 'KeyR' && match.phase === 'matchEnd') startFight(lastKind);
    else if (code === 'KeyT' && match.phase === 'matchEnd') { mode = 'title'; match = createMatch({ seed }); }
  }
}

let lastKind = 'cpu';
const input = createInput((code) => {
  if (mode === 'title' && code === 'Digit1') lastKind = 'cpu';
  if (mode === 'title' && code === 'Digit2') lastKind = '2p';
  if (mode === 'title' && code === 'Digit0') lastKind = 'demo';
  onMenuKey(code);
});

// Click a mode row on the title screen, or a fighter card to pick that side.
canvas.addEventListener('click', (e) => {
  unlockAudio();
  if (mode !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * ARENA.width;
  const y = ((e.clientY - rect.top) / rect.height) * ARENA.height;
  const rows = [
    { top: 444, kind: 'cpu' },
    { top: 488, kind: '2p' },
    { top: 532, kind: 'demo' },
  ];
  for (const row of rows) {
    if (y >= row.top && y < row.top + 36 && x > 340 && x < 940) {
      lastKind = row.kind;
      startFight(row.kind);
      return;
    }
  }
});

// ---- deterministic screenshot staging (?shot=start|play|end|win&seed=7) ----

function sparkBurst(matchObj, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const v = 260 + ((i * 53) % 220);
    matchObj.particles.push({
      x: x + Math.cos(a) * 14,
      y: y + Math.sin(a) * 10,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 80,
      life: 14 + (i % 9),
      maxLife: 30,
      size: 5 + (i % 4),
      color,
    });
  }
}

function stageShot(kind) {
  document.body.classList.add('shot');
  const m = createMatch({ seed });
  const kira = m.fighters[0];
  const doru = m.fighters[1];
  if (kind === 'start') {
    mode = 'title';
    selection = 0;
    match = m;
    return;
  }
  mode = 'fight';
  if (kind === 'play') {
    m.round = 2;
    m.wins = [1, 0];
    m.timerFrames = 41 * 60;
    m.timerSeconds = 41;
    m.phase = 'fight';
    m.banner = { text: '', sub: '', left: 0 };
    kira.x = 600; kira.facing = 1;
    kira.hp = 62; kira.meter = 64;
    kira.state = 'attack'; kira.attack = 'kick'; kira.attackT = 8; kira.attackLanded = true;
    doru.x = 692; doru.facing = -1;
    doru.hp = 45; doru.meter = 38;
    doru.state = 'hit'; doru.stateT = 6; doru.stun = 14;
    sparkBurst(m, 652, 492, '#ffb03a', 16);
  } else if (kind === 'end') {
    m.round = 2;
    m.wins = [1, 1];
    m.timerFrames = 33 * 60;
    m.timerSeconds = 33;
    m.phase = 'roundEnd';
    m.phaseT = 40;
    m.banner = { text: 'K.O.', sub: 'KIRA TAKES ROUND 2', left: 130 };
    kira.x = 560; kira.facing = 1;
    kira.hp = 38; kira.meter = 71;
    kira.state = 'win'; kira.stateT = 20;
    doru.x = 710; doru.facing = -1;
    doru.hp = 0; doru.meter = 44;
    doru.state = 'ko'; doru.stateT = 20;
    sparkBurst(m, 710, 520, '#e8442e', 12);
  } else if (kind === 'win') {
    m.round = 3;
    m.wins = [2, 1];
    m.timerFrames = 12 * 60;
    m.timerSeconds = 12;
    m.phase = 'matchEnd';
    m.phaseT = 60;
    m.matchWinner = 0;
    m.over = true;
    m.banner = { text: '', sub: '', left: 0 };
    kira.x = 560; kira.facing = 1;
    kira.hp = 55; kira.meter = 82;
    kira.state = 'win'; kira.stateT = 40;
    doru.x = 710; doru.facing = -1;
    doru.hp = 0; doru.meter = 30;
    doru.state = 'ko'; doru.stateT = 40;
    sparkBurst(m, 560, 420, '#ffd76a', 18);
  }
  match = m;
}

if (shot) {
  stageShot(shot);
  // Frozen frame: draw once with a fixed clock so the shot is identical
  // every run, then keep redrawing the same frozen state.
  renderer.draw(match, { mode, selection, paused: false, time: 600 });
  requestAnimationFrame(() => renderer.draw(match, { mode, selection, paused: false, time: 600 }));
} else {
  requestAnimationFrame(loop);
}
