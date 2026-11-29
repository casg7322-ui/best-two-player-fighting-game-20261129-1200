// Cinder Clash — pure fight simulation. No DOM, no audio, no network.
// Runs at a fixed 60 Hz step; the browser loop and the Node verifier share it.

import { ARENA, FIGHTER_DEFS, SPAWN_X, makeFighter, moveTotalFrames } from './fighters.js';

export function blankInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, sweep: false, bolt: false, rush: false };
}

export function createMatch(opts = {}) {
  const seed = opts.seed ?? 7;
  const match = {
    seed,
    round: 1,
    wins: [0, 0],
    timerFrames: ARENA.roundSeconds * 60,
    timerSeconds: ARENA.roundSeconds,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    drawCount: 0,
    replay: false,
    fighters: [makeFighter(0, SPAWN_X[0], 1), makeFighter(1, SPAWN_X[1], -1)],
    projectiles: [],
    particles: [],
    events: [], // one-frame sound notes, drained by the shell each frame
    banner: { text: 'ROUND 1', sub: 'FIRST TO 2 · 60 SECONDS', left: ARENA.introFrames },
    roundWinner: -1,
    matchWinner: -1,
    judgeNote: '',
    over: false,
  };
  return match;
}

function resetFighters(match) {
  match.fighters = [makeFighter(0, SPAWN_X[0], 1), makeFighter(1, SPAWN_X[1], -1)];
  match.projectiles = [];
  match.particles = [];
}

function startRound(match, seconds, bannerText, bannerSub) {
  resetFighters(match);
  match.timerFrames = seconds * 60;
  match.timerSeconds = seconds;
  match.phase = 'intro';
  match.phaseT = 0;
  match.banner = { text: bannerText, sub: bannerSub, left: ARENA.introFrames };
  match.roundWinner = -1;
}

function burst(match, x, y, color, count, speed, size) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (match.seed % 7) * 0.13;
    const v = speed * (0.5 + ((i * 37) % 10) / 16);
    match.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - speed * 0.25,
      life: 22 + ((i * 13) % 9),
      maxLife: 30,
      size: size * (0.7 + ((i * 29) % 10) / 22),
      color,
    });
  }
}

function bodyBox(f) {
  return { left: f.x - f.def.width / 2, right: f.x + f.def.width / 2, top: f.y - f.def.height, bottom: f.y };
}

function applyHit(match, atk, def, move, isProjectile) {
  const foeFacesAttacker = def.facing === -atk.facing;
  const blocked = def.state === 'block' && foeFacesAttacker && def.onGround;
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1);
    def.vx = atk.facing * 70;
    def.meter = Math.min(100, def.meter + 2);
    atk.meter = Math.min(100, atk.meter + 2);
    burst(match, def.x - def.facing * def.def.width / 2, def.y - def.def.height * 0.6, '#ffe9a8', 8, 240, 5);
    match.events.push({ sound: 'block' });
    return;
  }
  def.hp = Math.max(0, def.hp - move.damage);
  atk.meter = Math.min(100, atk.meter + 6);
  def.meter = Math.min(100, def.meter + 4);
  def.vx = atk.facing * move.knockback;
  def.attack = null;
  if (move.knockdown) {
    def.state = 'down';
    def.stateT = 0;
  } else {
    def.state = 'hit';
    def.stateT = 0;
    def.stun = move.stun;
  }
  const hx = def.x - def.facing * def.def.width / 2;
  const hy = def.y - def.def.height * 0.62;
  burst(match, hx, hy, atk.def.trim, 18, 420, 7);
  match.events.push({ sound: isProjectile ? 'boltHit' : move.kind === 'sweep' ? 'sweep' : 'hit' });
  if (def.hp <= 0) {
    def.state = 'ko';
    def.vx = atk.facing * 160;
    burst(match, def.x, def.y - def.def.height * 0.5, atk.def.color, 40, 520, 8);
    match.events.push({ sound: 'ko' });
  }
}

function meleeHitTest(match, atk, move) {
  const def = match.fighters[1 - match.fighters.indexOf(atk)];
  if (def.state === 'down' || def.state === 'ko' || def.state === 'win') return;
  const front = atk.x + atk.facing * (atk.def.width / 2);
  const reach = front + atk.facing * move.range;
  const boxL = Math.min(front, reach);
  const boxR = Math.max(front, reach);
  const boxT = atk.y - atk.def.height * 0.85;
  const boxB = atk.y - atk.def.height * 0.1;
  const b = bodyBox(def);
  const overlapX = boxL < b.right && boxR > b.left;
  const overlapY = boxT < b.bottom && boxB > b.top;
  if (overlapX && overlapY) {
    atk.attackLanded = true;
    applyHit(match, atk, def, move, false);
  }
}

function startAttack(f, key) {
  const move = f.def.moves[key];
  if (key === 'bolt' && f.boltCooldown > 0) return false;
  if (key === 'rush') {
    if (f.meter < move.meter) return false;
    f.meter -= move.meter;
  }
  f.state = 'attack';
  f.stateT = 0;
  f.attack = key;
  f.attackT = 0;
  f.attackLanded = false;
  f.vx = 0;
  if (key === 'bolt') f.boltCooldown = move.cooldown;
  return true;
}

function stepFighter(match, f, foe, input, dt) {
  if (f.boltCooldown > 0) f.boltCooldown--;
  if (f.state === 'ko' || f.state === 'win') return;

  if (f.state === 'down') {
    f.stateT++;
    if (f.stateT >= ARENA.downFrames) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
    return;
  }

  if (f.state === 'hit') {
    f.x += f.vx * dt;
    f.vx *= 0.86;
    f.stateT++;
    if (f.stateT >= (f.stun || 10)) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
    return;
  }

  if (f.state === 'attack') {
    const move = f.def.moves[f.attack];
    f.attackT++;
    if (move.kind === 'bolt' && f.attackT === move.startup) {
      const px = f.x + f.facing * (f.def.width / 2 + 14);
      match.projectiles.push({
        x: px, y: f.y - f.def.height * 0.62,
        vx: f.facing * move.speed, owner: match.fighters.indexOf(f),
        damage: move.damage, life: 0, color: f.def.color, trim: f.def.trim,
      });
      match.events.push({ sound: 'bolt' });
    }
    if (move.kind === 'rush' && f.attackT >= move.startup && f.attackT < move.startup + move.active) {
      f.vx = f.facing * ((move.travel / move.active) * 60);
      f.x += f.vx * dt;
    }
    if (move.kind !== 'bolt' && f.attackT >= move.startup && f.attackT < move.startup + move.active && !f.attackLanded) {
      meleeHitTest(match, f, move);
    }
    if (f.attackT >= moveTotalFrames(move)) {
      f.state = 'idle';
      f.stateT = 0;
      f.attack = null;
      f.vx = 0;
    }
    return;
  }

  if (f.state === 'block') {
    if (!input.block || !f.onGround) { f.state = 'idle'; f.stateT = 0; }
    f.x += f.vx * dt;
    f.vx *= 0.8;
    return;
  }

  // Idle / walk / jump: full control.
  if (f.onGround && (f.state === 'idle' || f.state === 'walk')) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
  if (input.block && f.onGround) {
    f.state = 'block';
    f.stateT = 0;
    f.vx = 0;
    return;
  }
  if (input.jump && f.onGround) {
    f.vy = -f.def.jumpSpeed;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
    match.events.push({ sound: 'jump' });
  }
  let moveX = 0;
  if (input.left) moveX -= 1;
  if (input.right) moveX += 1;
  if (moveX !== 0 && f.onGround) {
    f.vx = moveX * f.def.walkSpeed;
    if (f.state !== 'jump') f.state = 'walk';
  } else if (moveX !== 0 && !f.onGround) {
    // Air drift: slower than walking, so jump-ins still commit.
    f.vx = moveX * f.def.walkSpeed * 0.7;
  } else if (f.onGround) {
    f.vx = 0;
    if (f.state !== 'jump') f.state = 'idle';
  }
  if (f.onGround) {
    if (input.jab) startAttack(f, 'jab');
    else if (input.kick) startAttack(f, 'kick');
    else if (input.sweep) startAttack(f, 'sweep');
    else if (input.bolt) startAttack(f, 'bolt');
    else if (input.rush) startAttack(f, 'rush');
  }
  f.x += f.vx * dt;
}

function stepPhysics(match, f, dt) {
  if (!f.onGround) {
    f.vy += ARENA.gravity * dt;
    f.y += f.vy * dt;
    if (f.y >= ARENA.floorY) {
      f.y = ARENA.floorY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  const half = f.def.width / 2;
  if (f.x < ARENA.wallLeft + half) f.x = ARENA.wallLeft + half;
  if (f.x > ARENA.wallRight - half) f.x = ARENA.wallRight - half;
}

function separateBodies(match) {
  const [a, b] = match.fighters;
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < 120) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
  }
}

function stepProjectiles(match, dt) {
  for (const p of match.projectiles) {
    p.x += p.vx * dt;
    p.life++;
    const foe = match.fighters[1 - p.owner];
    const b = bodyBox(foe);
    const hit = foe.state !== 'down' && foe.state !== 'ko' && foe.state !== 'win'
      && p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom;
    if (hit) {
      const move = match.fighters[p.owner].def.moves.bolt;
      applyHit(match, match.fighters[p.owner], foe, move, true);
      p.life = 9999;
    }
    if (p.x < ARENA.wallLeft || p.x > ARENA.wallRight || p.life > 150) p.life = 9999;
  }
  match.projectiles = match.projectiles.filter((p) => p.life < 9999);
}

function stepParticles(match, dt) {
  for (const p of match.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    p.life--;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
}

function endRound(match, winner, kind) {
  match.roundWinner = winner;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  const [a, b] = match.fighters;
  if (kind === 'ko' && winner >= 0) {
    match.fighters[winner].state = 'win';
    match.fighters[winner].stateT = 0;
    match.fighters[winner].vx = 0;
    match.banner = { text: 'K.O.', sub: `${match.fighters[winner].def.name} TAKES ROUND ${match.round}`, left: ARENA.roundEndHold };
  } else if (kind === 'time') {
    if (winner >= 0) {
      match.fighters[winner].state = 'win';
      match.fighters[winner].stateT = 0;
      match.banner = { text: 'TIME UP', sub: `${match.fighters[winner].def.name} TAKES ROUND ${match.round} ON HEALTH`, left: ARENA.roundEndHold };
    } else {
      match.banner = { text: 'DRAW', sub: 'EVEN ON HEALTH — ROUND REPLAYS AT 30 SECONDS', left: ARENA.roundEndHold };
    }
  }
}

function resolveRoundEnd(match) {
  const w = match.roundWinner;
  if (w === -1) {
    // A draw. First one replays the round at 30 seconds; a second goes to the judges.
    match.drawCount++;
    if (match.drawCount === 1) {
      match.replay = true;
      startRound(match, ARENA.replaySeconds, 'ROUND ' + match.round, 'DRAW REPLAY · FIRST TO 2 · 30 SECONDS');
      return;
    }
    const [a, b] = match.fighters;
    const judgeWinner = a.meter === b.meter ? 0 : a.meter > b.meter ? 0 : 1;
    match.judgeNote = `JUDGE DECISION — HIGHER METER TAKES IT: ${match.fighters[judgeWinner].def.name} (${Math.round(match.fighters[judgeWinner].meter)} vs ${Math.round(match.fighters[1 - judgeWinner].meter)})`;
    match.roundWinner = judgeWinner;
    match.drawCount = 0;
    // Award the round but keep the judge banner visible through the intro:
    // awardRound's startRound call takes the banner text/sub as arguments.
    awardRound(match, judgeWinner, 'JUDGE DECISION', match.judgeNote);
    return;
  }
  match.drawCount = 0;
  awardRound(match, w);
}

function awardRound(match, winner, introBanner, introSub) {
  match.wins[winner]++;
  if (match.wins[winner] >= 2) {
    match.matchWinner = winner;
    match.phase = 'matchEnd';
    match.phaseT = 0;
    match.over = true;
    const loser = match.fighters[1 - winner];
    if (loser.state !== 'ko') { loser.state = 'ko'; loser.stateT = 0; }
    match.fighters[winner].state = 'win';
    match.fighters[winner].stateT = 0;
    burst(match, match.fighters[winner].x, match.fighters[winner].y - 120, '#ffd76a', 30, 480, 8);
    match.events.push({ sound: 'win' });
  } else {
    match.round++;
    startRound(match, ARENA.roundSeconds,
      introBanner || ('ROUND ' + match.round),
      introSub || 'FIRST TO 2 · 60 SECONDS');
  }
}

export function stepMatch(match, inputs) {
  const dt = 1 / 60;
  if (match.banner.left > 0) match.banner.left--;

  if (match.phase === 'intro') {
    match.phaseT++;
    if (match.phaseT === 70) match.events.push({ sound: 'bell' });
    if (match.phaseT >= ARENA.introFrames) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.banner = { text: 'FIGHT!', sub: '', left: 42 };
    }
    return;
  }

  if (match.phase === 'fight') {
    match.timerFrames--;
    match.timerSeconds = Math.max(0, Math.ceil(match.timerFrames / 60));
    const [a, b] = match.fighters;
    stepFighter(match, a, b, inputs[0], dt);
    stepFighter(match, b, a, inputs[1], dt);
    stepPhysics(match, a, dt);
    stepPhysics(match, b, dt);
    separateBodies(match);
    stepProjectiles(match, dt);
    stepParticles(match, dt);
    const aDead = a.hp <= 0;
    const bDead = b.hp <= 0;
    if (aDead && bDead) endRound(match, -1, 'ko');
    else if (aDead) endRound(match, 1, 'ko');
    else if (bDead) endRound(match, 0, 'ko');
    else if (match.timerFrames <= 0) {
      if (a.hp === b.hp) endRound(match, -1, 'time');
      else endRound(match, a.hp > b.hp ? 0 : 1, 'time');
    }
    return;
  }

  if (match.phase === 'roundEnd') {
    match.phaseT++;
    stepParticles(match, dt);
    if (match.phaseT >= ARENA.roundEndHold) resolveRoundEnd(match);
    return;
  }

  // matchEnd: hold the overlay; particles keep drifting.
  if (match.phase === 'matchEnd') {
    match.phaseT++;
    stepParticles(match, dt);
  }
}

export { FIGHTER_DEFS };
